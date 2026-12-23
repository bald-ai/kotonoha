/**
 * Her own copy of the game: the same single file, with the giver's settings written into <script id="gift">. Built from the page itself,
 * because a file:// page may not read its own address. Everything the game added to the page at run time stays out of it.
 */
import type { Gift } from './gift';

/** The loading picture is thrown away once the game runs; keep its markup for the copy. */
const WAIT = typeof document === 'undefined' ? '' : (document.getElementById('wait')?.outerHTML ?? '');
const HEAD = typeof document === 'undefined' ? [] : [...document.head.childNodes];

export function giftJson(g: Gift): string {
  const { set: _set, ...rest } = g;
  return JSON.stringify({ id: Date.now().toString(36), ...rest }).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}
const text = (n: Node): string => (n instanceof Element ? n.outerHTML : n.nodeType === Node.COMMENT_NODE ? `<!--${(n as Comment).data}-->` : (n.textContent ?? ''));
export function personalFile(g: Gift): string {
  const code = [...document.scripts].find((s) => !s.id && !s.src && (s.textContent?.length ?? 0) > 1000);
  if (!code) throw new Error('the game cannot find its own code');
  return `<!DOCTYPE html>\n<html lang="en">\n<head>${HEAD.map(text).join('')}</head>\n<body>\n<canvas id="view" tabindex="0"></canvas>\n${WAIT}\n<div id="ui"></div>\n<script id="gift" type="application/json">${giftJson(g)}</script>\n<script>${code.textContent}</script>\n</body>\n</html>\n`;
}
/** Inside another page (a preview, a sandbox) the browser will not hand out files. */
export const canGiveFile = (): boolean => { try { return window.self === window.top; } catch { return false; } };
export function giveFile(g: Gift, name = 'Kotonoha.html'): void {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([personalFile(g)], { type: 'text/html;charset=utf-8' }));
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}
