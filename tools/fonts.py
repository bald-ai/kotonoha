#!/usr/bin/env python3
"""Cuts the game's fonts down to the characters we really use and writes them to assets/fonts/.

    python3 tools/fonts.py            regenerate (run it when test/ui-fonts.test.mjs complains)
    python3 tools/fonts.py --check    only print what is missing, change nothing

Characters come from the real strings: every string, template and text file in src/ (comments don't count), src/ink/glyphs.txt,
all kana, and Latin with Central and Western European accents for names and notes.
Needs: pip install fonttools brotli. The full fonts are fetched once into a cache folder outside the repository.
"""
import io, json, os, re, subprocess, sys
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
CACHE = os.environ.get('KOTONOHA_FONTS', '/home/claude/fonts-src')
OUT = os.path.join(ROOT, 'assets/fonts')
BASE = 'https://raw.githubusercontent.com/google/fonts/main/ofl/'
BUDGET = 450 * 1024

LATIN = (''.join(chr(c) for c in range(0x20, 0x7f))
  + 'ÁÄČĎÉĚËÍÎĽĹŇÓÔÖŐŔŘŠŤÚŮÜŰÝŽáäčďéěëíîľĺňóôöőŕřšťúůüűýžĄĆĘŁŃŚŹŻąćęłńśźżßÀÂÃÅÆÇÈÊÌÏÐÑÒÕØÙÛÞŸàâãåæçèêìïðñòõøùûþÿŒœĂăȘșȚțĐđĞğİıŞşĀāĒēĢģĪīĶķĻļŅņŪūĖėĮįŲųẞ'
  + '\u00a0–—‘’‚“”„«»‹›…·•×÷¡¿§©°†‡&№')
KANA = ''.join(chr(c) for c in range(0x3041, 0x3097)) + ''.join(chr(c) for c in range(0x30a1, 0x30fb))
JA_MARKS = '、。・ー々〆〜～…‥「」『』（）【】〈〉《》！？：；＝゠゛゜ゝゞヽヾ　―〇' + '０１２３４５６７８９'

FONTS = [  # file in assets, family folder, source file, which characters
  ('klee.woff2', 'kleeone', 'KleeOne-SemiBold.ttf', 'ja'),   # Japanese in small sizes, and everything the player writes herself (so it needs Latin too)
  ('fell.woff2', 'imfelldoublepica', 'IMFELLDoublePica-Regular.ttf', 'la'),
  ('fell-italic.woff2', 'imfelldoublepica', 'IMFELLDoublePica-Italic.ttf', 'la'),
]

def strip_comments(s):
    # good enough for our own sources: keeps strings and templates, drops line and block comments outside of them
    return re.sub(r'''("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|/\*[\s\S]*?\*/|(?<!:)//[^\n]*''', lambda m: m.group(1) or ' ', s)

def used():
    chars = set()
    for base, _, files in os.walk(os.path.join(ROOT, 'src')):
        for f in files:
            if not f.endswith(('.ts', '.css', '.html', '.txt', '.svg', '.json')): continue
            s = open(os.path.join(base, f), encoding='utf8').read()
            if f == 'glyphs.txt': s = '\n'.join(l for l in s.split('\n') if not l.startswith('#'))
            elif f.endswith('.ts'): s = strip_comments(s)
            chars |= set(s)
    return {c for c in chars if ord(c) > 0x7e}

# Klee has the accents but not every accented letter. She may write her notes in Czech or Polish, so the missing ones are put together
# from Klee's own parts. (accent glyph, how: top = centred above, tick = small hook to the right, tail = below right, comma = below)
COMPOSE = {
  'Č': ('C', 'uni030C', 'top'), 'č': ('c', 'uni030C', 'top'), 'Ď': ('D', 'uni030C', 'top'), 'ď': ('d', 'quoteright', 'tick'), 'Ľ': ('L', 'quoteright', 'tick'), 'ľ': ('l', 'quoteright', 'tick'),
  'Ĺ': ('L', 'acutecomb', 'top'), 'ĺ': ('l', 'acutecomb', 'top'), 'Ň': ('N', 'uni030C', 'top'), 'ň': ('n', 'uni030C', 'top'), 'Ŕ': ('R', 'acutecomb', 'top'), 'ŕ': ('r', 'acutecomb', 'top'),
  'Ř': ('R', 'uni030C', 'top'), 'ř': ('r', 'uni030C', 'top'), 'Ť': ('T', 'uni030C', 'top'), 'ť': ('t', 'quoteright', 'tick'), 'Ő': ('O', 'uni030B', 'top'), 'ő': ('o', 'uni030B', 'top'),
  'Ű': ('U', 'uni030B', 'top'), 'ű': ('u', 'uni030B', 'top'), 'Ą': ('A', 'uni0328', 'tail'), 'ą': ('a', 'uni0328', 'tail'), 'Ę': ('E', 'uni0328', 'tail'), 'ę': ('e', 'uni0328', 'tail'),
  'Ć': ('C', 'acutecomb', 'top'), 'ć': ('c', 'acutecomb', 'top'), 'Ń': ('N', 'acutecomb', 'top'), 'ń': ('n', 'acutecomb', 'top'), 'Ś': ('S', 'acutecomb', 'top'), 'ś': ('s', 'acutecomb', 'top'),
  'Ź': ('Z', 'acutecomb', 'top'), 'ź': ('z', 'acutecomb', 'top'), 'Ż': ('Z', 'uni0307', 'top'), 'ż': ('z', 'uni0307', 'top'), 'Ș': ('S', 'comma', 'comma'), 'ș': ('s', 'comma', 'comma'), 'Ț': ('T', 'comma', 'comma'), 'ț': ('t', 'comma', 'comma'),
}
def compose(f):
    from fontTools.pens.ttGlyphPen import TTGlyphPen
    from fontTools.pens.transformPen import TransformPen
    cmap, gs, glyf, hmtx = f.getBestCmap(), f.getGlyphSet(), f['glyf'], f['hmtx']
    order = f.getGlyphOrder()
    for ch, (base, mark, how) in COMPOSE.items():
        if ord(ch) in cmap: continue
        b, m = cmap[ord(base)], mark
        gb, gm = glyf[b], glyf[m]
        w = hmtx[b][0]; pen = TTGlyphPen(gs); gs[b].draw(pen)
        mid = (gb.xMin + gb.xMax) / 2; k = 1; dy = 0; extra = 0
        if how == 'top':
            dx = mid - (gm.xMin + gm.xMax) / 2 + 14   # Klee leans its accents a little to the right
            dy = max(0, gb.yMax + 58 - gm.yMin) if gb.yMax > 560 else 0
        elif how == 'tick': k = 0.72; dx = gb.xMax + 26 - gm.xMin * k; dy = gb.yMax + 40 - gm.yMax * k; extra = 74
        elif how == 'tail': dx = gb.xMax - gm.xMax + 6; dy = -6
        else: k = 0.7; dx = mid - (gm.xMin + gm.xMax) / 2 * k; dy = -150
        gs[m].draw(TransformPen(pen, (k, 0, 0, k, dx, dy)))
        name = 'uni%04X' % ord(ch)
        g = pen.glyph(); glyf[name] = g; g.recalcBounds(glyf); hmtx[name] = (w + extra, g.xMin)
        if 'vmtx' in f: f['vmtx'][name] = f['vmtx'][b]
        for t in f['cmap'].tables:
            if t.isUnicode(): t.cmap[ord(ch)] = name
    f.setGlyphOrder(f.getGlyphOrder())

def is_ja(c):
    o = ord(c)
    return 0x3000 <= o <= 0x30ff or 0x3400 <= o <= 0x9fff or 0xff00 <= o <= 0xffef or 0xf900 <= o <= 0xfaff

def source(folder, name):
    p = os.path.join(CACHE, name)
    if not os.path.exists(p):
        os.makedirs(CACHE, exist_ok=True)
        subprocess.run(['curl', '-sf', '--max-time', '120', '-o', p, BASE + folder + '/' + name], check=True)
    return p

def main():
    check = '--check' in sys.argv
    u = used()
    ja = {c for c in u if is_ja(c)} | set(KANA) | set(JA_MARKS)
    la = set(LATIN) | {c for c in u if not is_ja(c) and ord(c) < 0x2500}
    want = {'ja': ja, 'la': la}
    man = os.path.join(OUT, 'chars.json')
    if check:
        have = json.load(open(man, encoding='utf8')) if os.path.exists(man) else {'ja': '', 'la': ''}
        for k in want: print(k, 'missing:', ''.join(sorted(want[k] - set(have[k]))) or 'nothing')
        return
    os.makedirs(OUT, exist_ok=True)
    total, got = 0, {}
    for out, folder, name, kind in FONTS:
        f = TTFont(source(folder, name))
        if folder == 'kleeone': compose(f)
        cmap = f.getBestCmap()
        need = want[kind] | (set(LATIN) if kind == 'ja' else set())
        chars = {c for c in need if ord(c) in cmap}
        lost = ''.join(sorted(c for c in need if ord(c) not in cmap and not c.isspace()))
        o = subset.Options()
        o.flavor = 'woff2'; o.hinting = False; o.desubroutinize = True; o.name_IDs = [1, 2]; o.name_languages = [0x409]; o.notdef_outline = True
        o.layout_features = ['kern', 'liga', 'mark', 'mkmk', 'ccmp', 'locl', 'vert', 'vrt2', 'vkrn'] if kind == 'ja' else ['kern', 'liga', 'mark', 'mkmk', 'ccmp', 'locl', 'swsh', 'dlig']
        o.drop_tables += ['DSIG', 'GDEF'] if kind == 'ja' else ['DSIG']
        s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in chars]); s.subset(f)
        p = os.path.join(OUT, out); subset.save_font(f, p, o)
        n = os.path.getsize(p); total += n
        got.setdefault(kind, set(chars)); got[kind] &= chars
        print(f'{out:20s} {len(chars):4d} characters  {n/1024:6.1f} KB' + (f'   not in this font: {lost}' if lost else ''))
    lic = os.path.join(OUT, 'OFL.txt')
    if not os.path.exists(lic):
        parts = []
        for folder in ('kleeone', 'imfelldoublepica'):
            r = subprocess.run(['curl', '-sf', '--max-time', '60', BASE + folder + '/OFL.txt'], check=True, capture_output=True)
            parts.append(folder + '\n\n' + r.stdout.decode('utf8'))
        open(lic, 'w', encoding='utf8').write('\n\n----------\n\n'.join(parts))
    json.dump({k: ''.join(sorted(v)) for k, v in got.items()}, open(man, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    print(f'total {total/1024:.0f} KB of {BUDGET/1024:.0f} KB')
    if total > BUDGET: sys.exit('over the font budget')

main()
