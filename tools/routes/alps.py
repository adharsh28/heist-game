# Turns the real road along Lake Uri (Altdorf, Flüelen, Axenstrasse, Brunnen, Seewen) into the game's route file.
# alps.json holds [longitude, latitude] points of that road from OpenStreetMap, (c) OpenStreetMap contributors, ODbL.
# Run: python3 tools/routes/alps.py
import json, math, os
H = os.path.dirname(os.path.abspath(__file__)); P = json.load(open(os.path.join(H, 'alps.json'))); STEP = 10
la0 = P[0][1]; lo0 = P[0][0]; kx = 111320 * math.cos(math.radians(46.95)); ky = 111132
xy = [((lo - lo0) * kx, (la - la0) * ky) for lo, la in P]
def resample(p, d):
    o = [p[0]]; left = d
    for a, b in zip(p, p[1:]):
        L = math.dist(a, b); t = left
        while t <= L: o.append((a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L)); t += d
        left = t - L
    return o
r = resample(xy, STEP)
for _ in range(70): r = [r[0]] + [((a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4) for a, b, c in zip(r, r[1:], r[2:])] + [r[-1]]
r = resample(r, STEP); n = len(r)
def near(lat): y = (lat - la0) * ky; return min(range(n), key=lambda i: abs(r[i][1] - y)) * STEP
m = {'station': near(46.9017), 'tell': near(46.930), 'sisikon': near(46.950), 'brunnen': near(46.9945), 'lift': near(47.0215)}
def rad(i): a, b, c = r[i - 3], r[i], r[i + 3]; A = math.dist(a, b); B = math.dist(b, c); C = math.dist(a, c); s = abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; return A * B * C / (4 * s + 1e-9)
R = [(round(rad(i)), i * STEP) for i in range(3, n - 3)]; print('points', n, 'length', (n - 1) * STEP, 'marks', m, 'tightest', sorted(R)[:6])
json.dump({'step': STEP, 'marks': m, 'len': (n - 1) * STEP, 'pts': [[round(-x, 1), round(y, 1)] for x, y in r]}, open(os.path.join(H, '..', '..', 'public', 'assets', 'data', 'route_alps.json'), 'w'), separators=(',', ':'))
