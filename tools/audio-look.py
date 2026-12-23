#!/usr/bin/env python3
"""Measures and draws what tools/audio-hear.mjs has heard.
   python3 tools/audio-look.py /tmp/hear/a1s1.json [--wav]      numbers, <place>.res.json, <place>.png
   python3 tools/audio-look.py --table /tmp/hear a1s1 a1s2 …    one line per place
Loudness is K-weighted (ITU-R BS.1770): momentary = 0.4 s, short = 3 s, whole = gated. dB of an effect against the music: its loudest 0.1 s against the music of the three seconds around it."""
import json, os, sys
import numpy as np
from scipy import signal

def table(d, ids):
    rows, tot = [], []
    for i in ids:
        f = f'{d}/{i}.res.json'
        if os.path.exists(f): rows.append(json.load(open(f)))
    H = ['place', 'min', 'LUFS', 'music', 'loudest3s', 'peak', 'crest', 'fx/10s', 'most', 'same/min', 'silence', '<60Hz', '>5kHz', 'louder', 'lost', 'late', 'cue on cue', 'clicks', 'gaps']
    print('  '.join(h.rjust(max(5, len(h))) for h in H))
    for r in rows:
        v = [r['id'], f"{r['min']:.1f}", f"{r['lufs']:.1f}", f"{r['music']:.1f}", f"{r['max3s']:.1f}", f"{r['tp']:.1f}", f"{r['crest']:.1f}", f"{r['per10']:.1f}", f"{r['most10']}", f"{r['same']:.1f}", f"{r['silence']:.0f}", f"{r['low']:.0f}", f"{r['high']:.0f}", f"{r['louder']}", f"{r['lost']}", f"{r['late']}", f"{r['covered']}", f"{r['clicks']}", f"{r['gaps']}"]
        print('  '.join(x.rjust(max(5, len(h))) for x, h in zip(v, H)))
    if len(rows) > 1:
        m = sum(r['min'] for r in rows); E = sum(10 ** (r['lufs'] / 10) * r['min'] for r in rows) / m
        print(f"all: {m:.0f} min, {10 * np.log10(E):.1f} LUFS, loudest place {max(r['lufs'] for r in rows):.1f}, softest {min(r['lufs'] for r in rows):.1f}, peak {max(r['tp'] for r in rows):.1f} dB, {sum(r['lost'] for r in rows)} sounds lost, {sum(r['late'] for r in rows)} late")

if sys.argv[1] == '--table': table(sys.argv[2], sys.argv[3:]); sys.exit(0)
J = json.load(open(sys.argv[1])); d = os.path.dirname(sys.argv[1]); sr = J['sr']; ID = J['id']; t0 = J['start']; N = J['frames']
L = lambda e: -0.691 + 10 * np.log10(np.maximum(e, 1e-12))
load = lambda f: np.memmap(f'{d}/{f}', dtype=np.float32, mode='r')
dry = load(f'{ID}.dry.f32').reshape(-1, 2); N = min(N, len(dry))
rooms = []
for r in J['rooms']:
    x = load(r['file']).reshape(-1, 2); h = np.array(load(r['ir'])).reshape(2, -1).T; rooms.append((r['at'], x, h, [np.zeros((h.shape[0], 1))[:, 0] for _ in range(2)]))
G = 10 ** (3.999843853973347 / 20); V = G ** 0.4996667741545416
def kw(sr):
    K = np.tan(np.pi * 1681.974450955533 / sr); Q = 0.7071752369554196; a0 = 1 + K / Q + K * K
    A = ([(G + V * K / Q + K * K) / a0, 2 * (K * K - G) / a0, (G - V * K / Q + K * K) / a0], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0])
    K = np.tan(np.pi * 38.13547087602444 / sr); Q = 0.5003270373238773; a0 = 1 + K / Q + K * K
    return A, ([1, -2, 1], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0])
A, B = kw(sr); za = [np.zeros(2), np.zeros(2)]; zb = [np.zeros(2), np.zeros(2)]
hop = int(round(J['tick'] * sr)); hs = hop / sr; E = np.zeros(N // hop + 1); BL = (60 * sr // hop) * hop
tp = 0; tpt = 0; clicks = []; wav = None; spec = []; F = 2048
if '--wav' in sys.argv:
    import wave; wav = wave.open(f'{d}/{ID}.wav', 'wb'); wav.setnchannels(2); wav.setsampwidth(2); wav.setframerate(sr)
BEND, ROOM = J.get('ceil', [0.7, 0.3]); ceil = lambda x: np.where(np.abs(x) <= BEND, x, np.sign(x) * (BEND + ROOM * np.tanh((np.abs(x) - BEND) / ROOM)))
bent = 0; fr = np.fft.rfftfreq(F, 1 / sr); psd = np.zeros(len(fr)); last = np.zeros((2, 2))
for p in range(0, N, BL):
    n = min(BL, N - p); y = np.array(dry[p:p + n], dtype=np.float64)
    for at, x, h, tail in rooms:
        a = max(0, p - at); b = min(len(x), p + n - at); o = max(0, at - p)
        for c in range(2):
            z = np.zeros(n + len(h)); z[:len(tail[c])] += tail[c][:len(z)]
            if b > a and np.any(x[a:b, c]): w = signal.oaconvolve(np.asarray(x[a:b, c], dtype=np.float64), h[:, c]); z[o:o + len(w)] += w[:len(z) - o]
            y[:, c] += z[:n]; tail[c] = z[n:]
    bent += int(np.sum(np.abs(y) > BEND)); y = ceil(y)
    for c in range(2):
        q, za[c] = signal.lfilter(*A, y[:, c], zi=za[c]); q, zb[c] = signal.lfilter(*B, q, zi=zb[c]); q = q * q; m = n // hop
        E[p // hop:p // hop + m] += q[:m * hop].reshape(m, hop).mean(axis=1)
        # between the samples, too: four times finer, only around the peaks
        k = np.flatnonzero(np.abs(y[:, c]) > max(0.05, tp * 0.8))
        if len(k):
            for s in np.unique(k // 512)[:4000]:
                g = y[max(0, s * 512 - 32):s * 512 + 544, c]; u = np.abs(signal.resample_poly(g, 4, 1)).max()
                if u > tp: tp = u; tpt = t0 + (p + s * 512) / sr
        # a click: one step of the second difference far above what goes on around it
        v = np.abs(np.diff(y[:, c], 2, prepend=[last[c, 0], last[c, 1]])); last[c] = y[-2:, c]
        w = signal.lfilter([0.004], [1, -0.996], v, zi=[v[:200].mean() * 0.996])[0]; w = np.concatenate([[w[0]] * 3, w[:-3]])
        aft = np.concatenate([w[int(0.004 * sr):], [w[-1]] * int(0.004 * sr)])
        k = np.flatnonzero((v > 14 * np.maximum(w, 1e-5)) & (v > 0.006) & (v > 9 * np.maximum(aft, 1e-5)))
        for s in k:
            t = t0 + (p + s) / sr
            if not clicks or t - clicks[-1][0] > 0.02: clicks.append((t, float(v[s])))
    mono = y.mean(axis=1); f, tt, S = signal.spectrogram(mono, sr, 'hann', F, F - (hop * 2 if hop * 2 < F else F), mode='psd'); spec.append((t0 + p / sr + tt, S[:, :])); psd += S.sum(axis=1)
    if wav: wav.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
if wav: wav.close()
E = E[:N // hop]; T = t0 + (np.arange(len(E)) + 0.5) * hs; k0 = np.searchsorted(T, 0) # the head start does not count
conv = lambda e, s: np.convolve(e, np.ones(max(1, round(s / hs))) / max(1, round(s / hs)), 'same')
M = conv(E, 0.4); S = conv(E, 3); mus = np.array(J['sums']['music'][:len(E)]); mus = np.pad(mus, (0, len(E) - len(mus))); Smus = conv(mus, 3)
al, fxe = [np.pad(np.array(J['sums'][k][:len(E)]), (0, max(0, len(E) - len(J['sums'][k])))) for k in ('all', 'fx')]; bed = np.maximum(conv(np.maximum(al - fxe, 0), 3), 10 ** ((-42 + 0.691) / 10)) # music and cues together; in silence the ear compares with the room
def gated(e):
    m = conv(e, 0.4); m = m[L(m) > -70]
    if not len(m): return -99
    g = L(m.mean()) - 10; return float(L(m[L(m) > g].mean()))
lufs, music = gated(E[k0:]), gated(mus[k0:]); secs = len(E[k0:]) * hs
plays = J['plays']; fx = [p for p in plays if p['tag'].startswith('sound:') or p['tag'].startswith('piece:beat')]; name = lambda p: p['tag'].split(':', 1)[1].split('#')[0]
cues = [p for p in plays if p['tag'].startswith('piece:') and not p['tag'].startswith('piece:beat')]
# effects per ten seconds, and the same one again
ft = np.array([p['t'] for p in fx if p['t'] >= 0]); per10 = len(ft) / max(1, secs) * 10; most = max([np.sum((ft >= t) & (ft < t + 10)) for t in ft], default=0)
by = {}
for p in fx:
    q = by.setdefault(name(p), dict(n=0, d=[], l=[], same=0, takes={}, lastk=None)); q['n'] += 1; i = min(len(E) - 1, max(0, int((p['t'] - t0) / hs)))
    q['l'].append(float(L(p['max']))); q['d'].append(float(L(p['max']) - L(bed[i]))); k = p['tag']; q['same'] += k == q['lastk']; q['lastk'] = k; q['takes'][k] = q['takes'].get(k, 0) + 1
loudest = max(((n, q['n'] / secs * 60) for n, q in by.items() if not n.startswith('step') and n != 'foxstep'), key=lambda x: x[1], default=('', 0))
# silence
quiet = L(M) < -58; best = run = 0; where = 0
for i in range(k0, len(quiet)):
    run = run + 1 if quiet[i] else 0
    if run > best: best = run; where = T[i] - run * hs
# the loudest moments and who makes them
who = J['who']; mom = L(M); top = []; order = np.argsort(-mom[k0:]) + k0
for i in order:
    if all(abs(T[i] - x[0]) > 4 for x in top):
        s = {}
        for j in range(max(0, i - 2), min(len(who), i + 2)):
            for a, e in who[j]: n = name(plays[a]); s[n] = s.get(n, 0) + e / 4
        s['MUSIC'] = float(mus[max(0, i - 2):i + 2].mean()); top.append((float(T[i]), float(mom[i]), [(n, round(float(L(e)), 1)) for n, e in sorted(s.items(), key=lambda x: -x[1])[:4]]))
    if len(top) >= 10: break
# cues that cover each other
cover = []
for i, a in enumerate(cues):
    for b in cues[i + 1:]:
        if b['t'] < a['t'] + min(a['dur'] * 0.6, 5) and b['t'] - a['t'] > 0.05 and not ('word' in name(a) and 'word' in name(b)): cover.append((round(b['t'], 1), name(a), name(b), round(b['t'] - a['t'], 1)))
lost = [a for a in J['asked'] if not a['ok'] and a['why'] == 'not ready']; late = [a for a in J['asked'] if a['ok'] and a['late'] and a['late'] > 0.06]
tot = psd.sum(); band = lambda a, b: float(10 * np.log10(psd[(fr >= a) & (fr < b)].sum() / tot + 1e-12)); bands = [round(band(a, b), 1) for a, b in [(20, 60), (60, 120), (120, 250), (250, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 8000), (8000, 12000)]]
louder = [(n, round(max(q['d']), 1), round(float(np.mean(q['l'])), 1), q['n'], round(q['n'] / secs * 60, 1)) for n, q in by.items() if max(q['d']) > 3]
busy = sorted((p['t'] - 0.01, p['t'] + min(p['dur'], 6) + 0.05) for p in plays if p['dur']) # paper, wood and picks crackle by themselves: only what happens between the sounds counts
def inside(t): return any(a <= t <= b for a, b in busy)
strange = [c for c in clicks if c[0] >= 0 and not inside(c[0])]
res = dict(id=ID, min=secs / 60, lufs=lufs, music=music, max3s=float(L(S[k0:]).max()), max400=float(mom[k0:].max()), tp=float(20 * np.log10(tp + 1e-9)), tpt=float(tpt), crest=float(20 * np.log10(tp + 1e-9) - lufs), per10=float(per10), most10=int(most), same=float(loudest[1]), samename=loudest[0], silence=float(best * hs), silenceat=float(where), low=round(band(0, 60)), high=round(band(5000, 12000)), louder=len(louder), lost=len(lost), late=len(late), covered=len(cover), clicks=len(strange), gaps=J['gaps'], bands=bands, bent=bent, top=top, bad=J['bad'], work=J['work'], memory=J['memory'], fx={n: dict(n=q['n'], permin=round(q['n'] / secs * 60, 2), lufs=round(float(np.mean(q['l'])), 1), over=round(float(np.mean(q['d'])), 1), overmax=round(float(max(q['d'])), 1), same=q['same'], takes=len(q['takes'])) for n, q in by.items()}, lostlist=sorted({a['key'] for a in lost}), latelist=sorted({(a['key'], round(a['late'], 2)) for a in late}), cover=cover, clicklist=[(round(a, 2), round(b, 4)) for a, b in strange[:40]])
json.dump(res, open(f'{d}/{ID}.res.json', 'w'), indent=1)
print(f"{ID}: {secs/60:.1f} min · whole {lufs:.1f} LUFS, music alone {music:.1f} · loudest 3 s {res['max3s']:.1f}, 0.4 s {res['max400']:.1f} · true peak {res['tp']:.1f} dB at {tpt:.1f} s · crest {res['crest']:.1f} · ceiling touched by {bent} samples · bands {bands}")
print(f"  effects {per10:.1f} per 10 s, most {most} · most often: {', '.join(f'{n} {q['n']}x' for n, q in sorted(by.items(), key=lambda x: -x[1]['n'])[:9])} · longest silence {best*hs:.1f} s at {where:.0f} s")
print('  loudest moments: ' + ' | '.join(f"{t:.1f} s {l:.1f}: " + ', '.join(f'{n} {e}' for n, e in s) for t, l, s in sorted(top)))
if louder: print('  louder than the music (dB over it, its own loudness, times, per minute): ' + ' · '.join(f'{n} +{x} ({l}) {c}x {m}/min' for n, x, l, c, m in sorted(louder, key=lambda x: -x[1])[:24]))
if lost: print('  LOST, not ready: ' + ', '.join(f"{a['key']}@{a['t']:.0f}s" for a in lost[:40]))
if late: print('  late: ' + ', '.join(f"{a['key']}@{a['t']:.0f}s +{a['late']:.2f}" for a in late[:30]))
if cover: print('  cue on cue: ' + ', '.join(f'{t} s {b} over {a} after {x} s' for t, a, b, x in cover[:20]))
if strange: print(f"  clicks? {len(strange)}: " + ', '.join(f'{a:.2f}' for a, b in strange[:20]))
g = [a for a in J['asked'] if not a['ok'] and a['why'] not in ('not ready', '')]
if g: c = {}; [c.__setitem__((a['key'], a['why']), c.get((a['key'], a['why']), 0) + 1) for a in g]; print('  dropped: ' + ', '.join(f'{k} {w} {n}x' for (k, w), n in sorted(c.items(), key=lambda x: -x[1])[:12]))

# ---- the picture ----
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap
plt.rcParams.update({'font.size': 7, 'axes.spines.top': False, 'axes.spines.right': False, 'font.family': ['Noto Sans CJK JP', 'DejaVu Sans']} if False else {'font.size': 7, 'axes.spines.top': False, 'axes.spines.right': False})
W = max(18, min(46, secs / 22)); fig, ax = plt.subplots(3, 1, figsize=(W, 11), dpi=70, sharex=True, gridspec_kw=dict(height_ratios=[4, 4, 2.2], hspace=0.05))
a = ax[0]; a.fill_between(T, -60, L(S), color='#d9e4ee', lw=0); a.plot(T, mom, color='#8aa4bb', lw=0.5); a.plot(T, L(S), color='#1f3f5b', lw=1.2); a.plot(T, L(Smus), color='#c0702a', lw=0.9); a.axhspan(-20, -16, color='#5b8c5a', alpha=0.12, lw=0); a.set_ylim(-55, -8); a.set_ylabel('LUFS: 0.4 s, 3 s, music (orange)'); a.grid(axis='y', lw=0.3)
for i, p in enumerate(cues): a.axvline(p['t'], color='#a23b52', lw=0.5, alpha=0.6); a.text(p['t'], -10.2 - 1.5 * (i % 4), name(p).replace('cue/', '').rsplit('/', 2)[0], color='#a23b52', fontsize=6.5)
for t, l, s in top: a.annotate(s[0][0], (t, l), xytext=(0, 5), textcoords='offset points', fontsize=6, color='#1f3f5b', ha='center')
for x in J['log']:
    if x[2] in ('hush', 'deaf', 'scene', 'mood', 'layers') and x[0] >= 0: a.text(x[0], -53.5 + 1.6 * (['layers', 'scene', 'mood', 'hush', 'deaf'].index(x[2])), f"{x[2]} {' '.join(str(y) for y in x[3:4])}", fontsize=5.5, color='#666')
b = ax[1]; names = [n for n, q in sorted(by.items(), key=lambda x: -x[1]['n'])][:44]; row = {n: i for i, n in enumerate(names)}
for p in fx:
    n = name(p)
    if n in row: q = float(L(p['max'])); i = min(len(E) - 1, max(0, int((p['t'] - t0) / hs))); over = q - float(L(bed[i])); b.scatter(p['t'], row[n], s=max(1, (q + 52) * 1.1), color='#a23b52' if over > 3 else '#c58b2a' if over > -4 else '#7892a8', lw=0, alpha=0.8)
b.set_yticks(range(len(names)), [f'{n} {by[n]["n"]}' for n in names], fontsize=5.6); b.set_ylim(len(names), -1); b.grid(axis='y', lw=0.2); b.set_ylabel('effects: red = louder than the music')
for x in J['log']:
    if x[2] == 'step': b.axvline(x[0], color='#bbb', lw=0.4); b.text(x[0], len(names) - 0.2, x[3], rotation=90, fontsize=5, va='bottom', color='#555')
    if x[2] == 'loop': b.text(x[0], -0.3, f'{x[3]} {x[4]}', fontsize=5, color='#287', rotation=20)
c = ax[2]; edges = np.geomspace(30, sr / 2 * 0.98, 90); cm = LinearSegmentedColormap.from_list('k', ['#ffffff', '#cfdbe6', '#6f8fab', '#24425c', '#7a1f36'])
for tt, S2 in spec:
    st = max(1, int(len(tt) / (len(T) / len(spec)) / 1)); Z = np.array([S2[(fr >= e0) & (fr < max(e1, e0 + sr / F))].sum(axis=0) if np.any((fr >= e0) & (fr < max(e1, e0 + sr / F))) else S2[np.argmin(abs(fr - e0))] for e0, e1 in zip(edges[:-1], edges[1:])]); q = 4; m = Z.shape[1] // q; Z = Z[:, :m * q].reshape(len(Z), m, q).mean(axis=2)
    if m > 1: c.pcolormesh(tt[:m * q:q], edges[:-1], 10 * np.log10(Z + 1e-13), cmap=cm, vmin=-95, vmax=-40, shading='nearest', rasterized=True)
c.set_yscale('log'); c.set_ylabel('Hz'); c.set_xlim(max(t0, -3), T[-1]); c.set_xlabel(f"{ID}: seconds · whole {lufs:.1f} LUFS, music {music:.1f}, peak {res['tp']:.1f} dB, effects {per10:.1f}/10 s")
fig.savefig(f'{d}/{ID}.png', bbox_inches='tight'); print(f'  picture: {d}/{ID}.png')
for f in [f'{ID}.dry.f32'] + [r['file'] for r in J['rooms']] + [r['ir'] for r in J['rooms']]: os.remove(f'{d}/{f}')
