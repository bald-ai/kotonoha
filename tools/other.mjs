// Firefox and WebKit (the engine of Safari) for our tools: the same little `page` that chrome.mjs hands out, spoken over plain WebDriver.
//
//   KOTONOHA_BROWSER=firefox node tools/bot.mjs a1s1 --file x.html        every tool that opens the game with chrome.mjs can do this
//   KOTONOHA_BROWSER=webkit  node tools/fullrun.mjs --file x.html
//
// Installed on this machine only (23 Dec): Firefox 162 and geckodriver from conda-forge in /home/claude/browsers/ff, WebKitGTK 2.52 from Ubuntu
// (apt install webkit2gtk-driver xvfb). WebKitGTK is Safari's engine with other pictures, sound and fonts underneath: what fails here fails in Safari,
// what works here still wants a real iPad. No touch, no network switch, no CDP: tests that need those stay in Chrome.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const HOME = process.env.KOTONOHA_BROWSERS ?? '/home/claude/browsers', sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
const KEYS = { Escape: '\uE00C', Enter: '\uE007', Tab: '\uE004', Backspace: '\uE003', Space: ' ', Shift: '\uE008', Control: '\uE009', ArrowLeft: '\uE012', ArrowUp: '\uE013', ArrowRight: '\uE014', ArrowDown: '\uE015', PageUp: '\uE00E', PageDown: '\uE00F' };
/** Lives in the page before the game does: remembers what the console says, because WebDriver cannot tell us. */
const watch = () => {
  const P = (window.__problems = []); addEventListener('error', (e) => P.push('uncaught: ' + (e.error?.stack || e.message))); addEventListener('unhandledrejection', (e) => P.push('uncaught: ' + (e.reason?.stack || e.reason)));
  for (const k of ['error', 'warn']) { const f = console[k]; console[k] = (...a) => { P.push((k === 'warn' ? 'warning: ' : '') + a.map((x) => x?.stack ?? String(x)).join(' ')); f.apply(console, a); }; }
};

export async function openOther(kind, { file, hash = '', w = 1280, h = 720, manual = true, init, /** Firefox: more settings, e.g. { 'security.fileuri.strict_origin_policy': true }: one cupboard per file, as people have it (geckodriver switches it off) */ prefs: more = {} } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `kotonoha-${kind}-`)), copy = path.join(dir, 'game.html'), kids = [], port = 4400 + Math.floor(Math.random() * 900), log = fs.openSync(path.join(dir, 'driver.txt'), 'w');
  fs.writeFileSync(copy, fs.readFileSync(path.resolve(file), 'utf8').replace('<head>', () => `<head><script>(${watch})();${init ? `(${init})();` : ''}</script>`));
  let disp; for (let n = 90 + Math.floor(Math.random() * 400); !disp; n++) if (!fs.existsSync(`/tmp/.X11-unix/X${n}`)) disp = `:${n}`;
  kids.push(spawn('Xvfb', [disp, '-screen', '0', `${w + 60}x${h + 220}x24`, '-nolisten', 'tcp'], { stdio: 'ignore', detached: true })); await sleep(1200);
  // Whatever happens to us, nothing stays behind: every child has its own group, and the browser belongs to the group of its driver.
  const end = (sig) => { for (const k of [...kids].reverse()) { try { process.kill(-k.pid, sig); } catch { /* gone */ } } }; process.once('exit', () => { end('SIGKILL'); fs.rmSync(dir, { recursive: true, force: true }); }); for (const x of ['SIGTERM', 'SIGINT']) process.once(x, () => process.exit(1));
  const env = { ...process.env, DISPLAY: disp, LIBGL_ALWAYS_SOFTWARE: '1', GALLIUM_DRIVER: 'llvmpipe', NO_AT_BRIDGE: '1', HOME: dir, MOZ_DISABLE_AUTO_SAFE_MODE: '1' };
  const [bin, args] = kind === 'firefox' ? [`${HOME}/ff/bin/geckodriver`, ['--port', String(port), '--binary', `${HOME}/ff/bin/FirefoxApp/firefox`, '--log', 'warn']] : ['WebKitWebDriver', [`--port=${port}`]];
  kids.push(spawn(bin, args, { stdio: ['ignore', log, log], env, detached: true }));
  const call = async (method, p, body) => {
    const r = await fetch(`http://127.0.0.1:${port}${p}`, { method, ...(body !== undefined ? { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } } : {}) }), j = await r.json();
    if (j.value?.error) throw new Error(`${kind}: ${j.value.error}: ${String(j.value.message).slice(0, 500)}`); return j.value;
  };
  for (let i = 0; i < 120; i++) { try { await call('GET', '/status'); break; } catch { await sleep(250); } }
  const prefs = { 'webgl.force-enabled': true, 'dom.max_script_run_time': 0, 'browser.shell.checkDefaultBrowser': false, 'app.update.enabled': false, 'datareporting.policy.dataSubmissionEnabled': false, 'services.settings.server': 'data:,', 'network.captive-portal-service.enabled': false, 'network.connectivity-service.enabled': false, ...more };
  const alwaysMatch = kind === 'firefox' ? { browserName: 'firefox', 'moz:firefoxOptions': { prefs } } : { browserName: 'MiniBrowser', 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } };
  const s = await call('POST', '/session', { capabilities: { alwaysMatch } }), S = `/session/${s.sessionId}`, act = (id, type, actions, parameters) => call('POST', `${S}/actions`, { actions: [{ type, id, ...(parameters ? { parameters } : {}), actions }] });
  await call('POST', `${S}/timeouts`, { script: 600000, pageLoad: 600000, implicit: 0 });
  const evaluate = async (fn, arg) => {
    const code = typeof fn === 'string' ? `(${fn.trim().replace(/;$/, '')})` : `(${fn})(a)`;
    const r = await call('POST', `${S}/execute/async`, { script: `const cb=arguments[arguments.length-1],a=arguments[0]===null?undefined:JSON.parse(arguments[0]);const end=(o)=>{o.p=(window.__problems||[]).splice(0);let t;try{t=JSON.stringify(o)}catch(e){t=JSON.stringify({e:'the answer cannot be written down: '+e,p:o.p})}cb(t)};(async()=>${code})().then((v)=>end({v}),(e)=>end({e:String((e&&e.message)||e)+'\\n'+((e&&e.stack)||'')}))`, args: [arg === undefined ? null : JSON.stringify(arg)] });
    const o = JSON.parse(r); for (const p of o.p ?? []) if (!/swiftshader|software WebGL|GPU stall|WebGL warning: .*(slow|performance)/i.test(p)) page.problems.push(p); if (o.e) throw new Error(o.e); return o.v;
  };
  const visible = '(e)=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1&&getComputedStyle(e).visibility!=="hidden"}';
  const list = (sel) => { const v = /:visible$/.test(sel), q = sel.replace(/:visible/g, ''); return `[...document.querySelectorAll(${JSON.stringify(q)})]${v ? `.filter(${visible})` : ''}`; };
  const box = (sel, i) => evaluate(`(()=>{const e=${list(sel)}[${i}];if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}})()`);
  const one = (sel, i) => ({ boundingBox: () => box(sel, i), count: async () => ((await box(sel, i)) ? 1 : 0), innerText: () => evaluate(`${list(sel)}[${i}].innerText`), inputValue: () => evaluate(`${list(sel)}[${i}].value`), click: async () => { const r = await box(sel, i); if (!r) throw new Error(`nothing at ${sel}`); await mouse.move(r.x + r.width / 2, r.y + r.height / 2); await mouse.down(); await mouse.up(); } });
  const mouse = {
    move: async (x, y, { steps = 1 } = {}) => { const from = mouse.at ?? [x, y]; await act('mouse', 'pointer', Array.from({ length: steps }, (_, i) => ({ type: 'pointerMove', duration: 16, origin: 'viewport', x: Math.round(from[0] + ((x - from[0]) * (i + 1)) / steps), y: Math.round(from[1] + ((y - from[1]) * (i + 1)) / steps) })), { pointerType: 'mouse' }); mouse.at = [x, y]; },
    down: () => act('mouse', 'pointer', [{ type: 'pointerDown', button: 0 }], { pointerType: 'mouse' }), up: () => act('mouse', 'pointer', [{ type: 'pointerUp', button: 0 }], { pointerType: 'mouse' }),
  };
  const key = (k) => KEYS[k] ?? k, until = async (f, timeout, what) => { const t = Date.now(); for (;;) { const r = await f(); if (r) return r; if (Date.now() - t > timeout) throw new Error(`${kind}: waited ${timeout} ms for ${what}`); await sleep(120); } };
  const page = {
    problems: [], kind, evaluate, mouse,
    keyboard: { press: (k) => act('keys', 'key', [{ type: 'keyDown', value: key(k) }, { type: 'keyUp', value: key(k) }]), down: (k) => act('keys', 'key', [{ type: 'keyDown', value: key(k) }]), up: (k) => act('keys', 'key', [{ type: 'keyUp', value: key(k) }]) },
    goto: (url) => call('POST', `${S}/url`, { url }), reload: () => call('POST', `${S}/refresh`, {}), waitForTimeout: sleep, addInitScript: () => { throw new Error('other browsers get their scripts from open({ init })'); },
    waitForFunction: (fn, arg, { timeout = 30000 } = {}) => until(() => evaluate(`(async () => !!(await ${typeof fn === 'string' ? `(${fn.trim().replace(/;$/, '')})` : `(${fn})(a)`}))()`, arg ?? undefined).catch(() => false), timeout, String(fn).slice(0, 80)), // (only yes or no: `() => window.__k` would send the whole game through JSON, and never come back)
    waitForSelector: (sel, { timeout = 30000 } = {}) => until(async () => (await one(sel, 0).count()) && one(sel, 0), timeout, sel), click: async (sel) => { await page.waitForSelector(sel); await one(sel, 0).click(); },
    locator: (sel) => ({ ...one(sel, 0), first: () => one(sel, 0), nth: (i) => one(sel, i), count: () => evaluate(`${list(sel)}.length`) }),
    screenshot: async ({ path: f } = {}) => { const b = Buffer.from(await call('GET', `${S}/screenshot`), 'base64'); if (f) fs.writeFileSync(f, b); return b; },
    context: () => { throw new Error(`${kind} speaks WebDriver: no touch and no developer tools here`); }, on: () => {},
  };
  // The window has a frame and a tool bar: make the picture inside as large as asked.
  let W = w, H = h + 90; for (let i = 0; i < 3; i++) { await call('POST', `${S}/window/rect`, { x: 0, y: 0, width: W, height: H }).catch(() => {}); await sleep(400); const [iw, ih] = await evaluate(() => [innerWidth, innerHeight]); if (iw === w && ih === h) break; W += w - iw; H += h - ih; }
  await page.goto(`${pathToFileURL(copy).href}#${[manual ? 'manual' : '', hash].filter(Boolean).join('&')}`);
  const close = async () => { try { await call('DELETE', S); } catch { /* gone */ } end('SIGTERM'); await sleep(600); end('SIGKILL'); fs.closeSync(log); fs.rmSync(dir, { recursive: true, force: true }); };
  return { browser: { close, kind, version: s.capabilities.browserVersion }, ctx: null, page, leave: close, close };
}
