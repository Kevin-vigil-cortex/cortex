"""Independent numbers for scripts/test-neuro-instruments-clean.cjs, computed with NumPy and SciPy.
Run: python3 scripts/fixtures/neuro-instruments-clean.py scripts/fixtures/neuro-instruments-clean.json"""
import json, sys, numpy as np
from scipy.signal import lfilter
ex = json.load(open(sys.argv[1])); pi = np.pi
def lcg(n):  # the same integer generator as neuroBenchNoise, everything after it is written anew
    s, u = 20261224, np.empty(n)
    for i in range(n): s = (s * 1664525 + 1013904223) % 2**32; u[i] = s / 2**32
    return u
raw = lcg(2 * 900000); raw = raw[0::2] + raw[1::2] - 1  # triangular, from -1 to 1
bell = lambda count, seed: raw[seed * count * 12:(seed + 1) * count * 12].reshape(count, 12).sum(1) / np.sqrt(2)
def pulse(ms, width=.245):
    a = np.asarray(ms) * .245 / width; y = 1.0055 * (.3 * np.exp(-((a - .5) / .25)**2) - np.exp(-(a / .15)**2)); return np.where(abs(a) > 2.5, 0, y)
def adc(s):
    t = np.arange(round(s['seconds'] * s['rateHz'])) / s['rateHz']; w, j = s['wave'], s['jump']
    v = 1000 * w['size'] * np.sin(2 * pi * (w['hz'] * t + w['turn'])) + np.where(t >= j['at'], 1000 * j['size'] * np.exp((j['at'] - t) / j['fade']), 0) + sum(p['size'] * pulse((t - p['at']) * 1000) for p in s['spikes'])
    return [int((abs(v) > r * 500).sum()) for r in s['range']['values']]
def band(x, lo, hi, rate, future):
    def low(x, edge): a = 1 - np.exp(-2 * pi * edge / rate); return lfilter([a], [1, a - 1], x, zi=[(1 - a) * x[0]])[0]
    for turn in range(2 if future else 1):
        for _ in range(2 if lo else 0): x = x - low(x, lo)
        for _ in range(2 if hi < rate / 2 else 0): x = low(x, hi)
        if future: x = x[::-1]
    return x
def filt(s, lo, hi, future):
    r, e = s['rateHz'], s['event']; pad = 8000 if r > 5000 else 6000; n = round(s['ms'] * r / 1000); ms = (np.arange(n + 2 * pad) - pad) * 1000 / r; inside = slice(pad, pad + n)
    one = e['size'] * pulse(ms - e['at'][0], e['width']); out = band(one, lo, hi, r, future); i = out.argmin(); j = one.argmin(); top = lambda y, i: i + (y[i - 1] - y[i + 1]) / (2 * (y[i - 1] - 2 * y[i] + y[i + 1]))
    left = lambda x: 100 * np.sqrt((band(x, lo, hi, r, future)[inside]**2).mean() / (x[inside]**2).mean())
    return [round(100 * out.min() / one.min(), 2), round(left(np.sin(2 * pi * s['hum']['hz'] * ms / 1000)), 2), round(left(np.sin(2 * pi * (s['drift']['hz'] * ms / 1000 + .1))), 2), round((top(out, i) - top(one, j)) * 1000 / r, 3), round(out[i:].max(), 2), round(out[:i].max(), 2)]
def robust(s):
    r = s['rateHz']; n = round(s['ms'] * r / 1000); t = np.arange(n) * 1000 / r; rows = []
    for busy in [0, 1] if 'loud' in s else [0]:
        cells = [s['spikes']] + ([s['loud']] if busy else []); x = s['noise'] * bell(n, s['seed']) + sum(c['size'] * pulse(t - at) for c in cells for at in c['at']); true = np.sort(np.concatenate([c['at'] for c in cells]))
        for name, sigma in (('sd', x.std()), ('median', np.median(abs(x)) / .6745)):
            result = []
            for k in np.arange(s['k']['min'], s['k']['max'] + .01, s['k']['step']):
                below = x <= -k * sigma; start = np.flatnonzero(below & ~np.r_[False, below[:-1]]); last, events = -99999, []
                for i in start:
                    if i - last >= r / 1000: last = i; events.append(t[i + x[i:i + r // 1000].argmin()])
                gap = abs(np.subtract.outer(true, events)) <= .5 + 1e-9 if events else np.zeros((len(true), 1), bool)
                result.append('%d/%d' % (gap.any(1).sum(), (~gap.any(0)).sum() if events else 0))
            rows.append([busy, name, round(sigma, 4), ' '.join(result)])
    return rows
def clouds(s, settings):
    a, b = s['cells']; n = a['spikes'] + b['spikes']; g = bell(3 * n, s['seed']).reshape(n, 3); v = raw[s['seed'] * (n + 2):(s['seed'] + 1) * (n + 2)]
    wait = -np.log(np.where(v < 0, (1 + v)**2 / 2, 1 - (1 - v)**2 / 2)); times = []
    for who, (c, w) in enumerate(((a, wait[:a['spikes'] + 1]), (b, wait[a['spikes'] + 1:]))):
        w = w / w.sum() * (s['seconds'] * 1000 - 3 * c['spikes']); at = 0
        for i in range(c['spikes']):
            at += w[i] + (3 if i else 0)
            for other in (times[:a['spikes']] if who else []): at = other + .6 if abs(at - other) < .6 else at
            times.append(at)
    times = np.array(times); who = np.repeat([0, 1], [a['spikes'], b['spikes']]); mid = np.array([[a['x'], a['y']], [b['x'], b['y']]])[who]; xy = mid * (1 + s['spread'] * g[:, :1]) + s['jitter'] * g[:, 1:]
    lo, hi = np.floor(xy.min(0) / 10 - .6) * 10, np.ceil(xy.max(0) / 10 + .6) * 10; out = []
    for split, tilt in settings:
        u = (xy - lo) / (hi - lo); right = u[:, 0] - (split - lo[0]) / (hi[0] - lo[0]) > np.tan(np.radians(tilt)) * (u[:, 1] - .5); wrong = int((who != right).sum())
        out.append([split, tilt] + [int(x) for q in (~right, right) for x in (q.sum(), (np.diff(np.sort(times[q])) < 2).sum())] + [min(wrong, n - wrong)])
    return out
for use in ('lab', 'lesson'):
    print(use, 'adc', json.dumps(adc(ex['adc'][use])))
    print(use, 'robust', json.dumps(robust(ex['robust'][use])))
print('lab filter', json.dumps([[*q, *filt(ex['filter']['lab'], *q)] for q in [(0, 10000, 0), (60, 10000, 0), (100, 10000, 0), (150, 10000, 0), (200, 10000, 0), (300, 10000, 0), (200, 5000, 0), (300, 2000, 0), (0, 500, 0), (60, 10000, 1), (200, 10000, 1), (300, 3000, 1)]]))
print('lesson filter', json.dumps([[*q, *filt(ex['filter']['lesson'], *q)] for q in [(0, 5, 0), (0, 10, 0), (0, 20, 0), (0, 30, 0), (.5, 20, 0), (2, 500, 0), (0, 20, 1), (.5, 10, 1)]]))
print('lab clouds', json.dumps(clouds(ex['clouds']['lab'], [(110, 0), (90, 30), (170, 0), (100, 45), (75, -20), (90, 0), (120, 60)])))
print('lesson clouds', json.dumps(clouds(ex['clouds']['lesson'], [(120, 0), (75, 0), (80, 0), (85, 0), (90, 0), (95, 0), (40, 0)])))
