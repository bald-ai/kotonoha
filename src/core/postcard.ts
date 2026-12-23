/**
 * The performance postcard: press P and the game writes one line about how smoothly it ran on this computer, ready to copy.
 * The player's machine is the only real graphics card we will ever measure, so this line is worth a lot.
 */
import type { App } from './app';

export function postcardLine(app: App): string {
  const gl = app.pipe.gl, ext = gl.getExtension('WEBGL_debug_renderer_info');
  let card = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).replace(/^ANGLE \((.*)\)$/, '$1').replace(/\s*Direct3D11.*$/, '').replace(/, or similar$/, '');
  if (card.length > 90) card = card.slice(0, 90);
  const s = app.stats.summary(app.governor.period), p = app.pipe, ms = (x: number) => x.toFixed(1);
  return `KOTONOHA ${__BUILD__} | ${card} | screen ${Math.round(app.width)}x${Math.round(app.height)} @${window.devicePixelRatio || 1} | painted ${Math.round(p.size.x * p.use.x)}x${Math.round(p.size.y * p.use.y)} | ${Math.round(1000 / app.governor.period)} Hz | median ${ms(s.median)} ms | worst 1% ${ms(s.worst1)} ms | longest ${ms(s.longest)} ms | on time ${(s.onTime * 100).toFixed(1)}% of ${s.frames} | scene ${app.ctx?.id ?? '-'} built in ${Math.round(app.buildStats.total)} ms`;
}

/** P shows it. Pass `show` to present the line your own way (the UI module does). */
export function installPostcard(app: App, show?: (line: string) => void): { toggle(): void } {
  if (show) { const t = () => show(postcardLine(app)); onP(t, () => null); return { toggle: t }; }
  let box: HTMLDivElement | null = null;
  const toggle = () => {
    if (box) { box.remove(); box = null; return; }
    const line = postcardLine(app);
    box = document.createElement('div');
    box.setAttribute('role', 'dialog');
    box.style.cssText = 'position:fixed;left:50%;bottom:6vh;transform:translateX(-50%) rotate(-.6deg);max-width:min(720px,88vw);background:#f6efdf;color:#2a2428;border:1.5px solid #2a2428;box-shadow:0 10px 30px rgba(30,20,20,.35);padding:18px 22px;font:15px/1.5 Georgia,"Times New Roman",serif;z-index:1000;pointer-events:auto';
    const h = document.createElement('div'); h.textContent = 'A postcard from this computer'; h.style.cssText = 'font-size:18px;margin-bottom:8px';
    const t = document.createElement('textarea'); t.value = line; t.readOnly = true; t.rows = 4; t.style.cssText = 'width:100%;box-sizing:border-box;resize:none;border:0;border-top:1px dashed #2a242866;background:transparent;color:inherit;font:13px/1.5 ui-monospace,Menlo,Consolas,monospace;padding:8px 0;outline:none';
    const b = document.createElement('button'); b.textContent = 'Copy'; b.style.cssText = 'font:inherit;background:#2a2428;color:#f6efdf;border:0;padding:8px 18px;cursor:pointer;margin-right:10px';
    const x = document.createElement('button'); x.textContent = 'Close'; x.style.cssText = 'font:inherit;background:transparent;color:inherit;border:1px solid #2a2428;padding:7px 16px;cursor:pointer';
    const done = () => { b.textContent = 'Copied'; };
    const byHand = () => { t.focus(); t.select(); try { if (document.execCommand('copy')) done(); } catch { b.textContent = 'Press Ctrl+C'; } };
    b.onclick = () => { if (navigator.clipboard?.writeText) navigator.clipboard.writeText(line).then(done, byHand); else byHand(); };
    x.onclick = toggle;
    box.append(h, t, b, x);
    app.ui.append(box);
  };
  onP(toggle, () => box?.querySelector('textarea') ?? null);
  return { toggle };
}
function onP(fn: () => void, own: () => Element | null): void {
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyP' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement && e.target !== own())) fn(); });
}
