/**
 * Her own copy of the game: the same single file, with the giver's settings written into <script id="gift">. Built from the page itself,
 * because a file:// page may not read its own address. Everything the game added to the page at run time stays out of it.
 */
import type { Gift } from './gift';

/** The loading picture is thrown away once the game runs; keep its markup for the copy. */
const WAIT = typeof document === 'undefined' ? '' : (document.getElementById('wait')?.outerHTML ?? '');
/** Only what is ours: nothing that a viewer around the page or an add-on of the browser has put into the head. */
const OURS = 'meta[charset],meta[name],meta[property],title,link[rel="icon"],style:not([class]):not([id])';
const HEAD = typeof document === 'undefined' ? [] : [...(document.head?.childNodes ?? [])].filter((n) => (n instanceof Element ? n.matches(OURS) : n.nodeType === Node.TEXT_NODE && !n.textContent?.trim()));

export function giftJson(g: Gift): string {
  const { set: _set, ...rest } = g;
  return JSON.stringify({ id: Date.now().toString(36), ...rest }).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}
const text = (n: Node): string => (n instanceof Element ? n.outerHTML : n.nodeType === Node.COMMENT_NODE ? `<!--${(n as Comment).data}-->` : (n.textContent ?? ''));
export function personalFile(g: Gift): string {
  const code = [...document.scripts].find((s) => !s.id && !s.src && (s.textContent?.length ?? 0) > 1000);
  if (!code) throw new Error('the game cannot find its own code');
  return `<!DOCTYPE html>\n<html lang="en" translate="no" class="notranslate">\n<head>${HEAD.map(text).join('')}</head>\n<body>\n<canvas id="view" tabindex="0"></canvas>\n${WAIT}\n<div id="ui"></div>\n<script id="gift" type="application/json">${giftJson(g)}</script>\n<script>${code.textContent}</script>\n</body>\n</html>\n`;
}
/** Inside another page (a preview, a sandbox) the browser will not hand out files. */
export const canGiveFile = (): boolean => { try { return window.self === window.top; } catch { return false; } };
type Hands = { save(o: { filename: string; data: string | Blob }): Promise<unknown> };
let hands: Promise<Hands | null> | null = null;
/** Claude's viewer hands out files for the page that lies in it, if the page was given that right; it asks the person first. Ask early: the answer takes a while. */
export function viewerHands(): Promise<Hands | null> {
  const c = (globalThis as unknown as { claude?: { use?(name: string): Promise<Hands | null> } }).claude; if (!c?.use) return Promise.resolve(null);
  return (hands ??= Promise.race([c.use('downloads').catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), 20000))]));
}
/** A file for whoever sits in front of the page: the way of the browser, or through the viewer around the page. false = nobody takes it here. */
export async function handOut(name: string, data: string | Blob, type = 'text/html;charset=utf-8'): Promise<boolean> {
  if (canGiveFile()) { const a = document.createElement('a'), url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); return true; }
  try { const v = await viewerHands(); if (!v) return false; await v.save({ filename: name, data }); return true; } catch { return false; }
}
export const giveFile = (g: Gift, name = 'Kotonoha.html'): Promise<boolean> => handOut(name, personalFile(g));
