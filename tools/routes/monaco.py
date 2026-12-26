# Joins a straight sea lane into Port Hercule to the real road from the harbour of Monaco to Villefranche-sur-Mer
# (tunnels under the Rock, Cap d'Ail, Basse Corniche, Eze, Beaulieu) and writes the game's route file.
# monaco.json holds [longitude, latitude] points of that road from OpenStreetMap, (c) OpenStreetMap contributors, ODbL.
# Run: python3 tools/routes/monaco.py
import json, math, os
H = os.path.dirname(os.path.abspath(__file__)); P = json.load(open(os.path.join(H, 'monaco.json'))); STEP = 10
lo0, la0 = P[0]; kx = 111320 * math.cos(math.radians(43.72)); ky = 111132
xy = [((lo - lo0) * kx, (la - la0) * ky) for lo, la in P]
SEA = 4480; QX = 62; R0 = 60  # length of the straight line; where it turns onto the road, and how wide that turn is
run = [0]
for a, b in zip(xy, xy[1:]): run.append(run[-1] + math.dist(a, b))
def resample(p, d):
    o = [p[0]]; left = d
    for a, b in zip(p, p[1:]):
        L = math.dist(a, b); t = left
        while t <= L: o.append((a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L)); t += d
        left = t - L
    return o
END = 13330  # the last hairpins down to the old harbour are left out: the road runs straight down to the quay instead
keep = [(p, r) for p, r in zip(xy, run) if p[1] < 10 - R0 - 6 and r < END]  # the road from the end of the bend on
a, b = keep[-8][0], keep[-1][0]; L = math.dist(a, b); tail = [(b[0] + (b[0] - a[0]) / L * t + .0011 * min(t, 170) ** 2 + .374 * max(0, t - 170), b[1] + (b[1] - a[1]) / L * t) for t in range(10, 460, 10)]
road = resample([(QX + 260, 10), (QX, 10)] + [(2 + R0 - math.sin(a) * R0, 10 - R0 + math.cos(a) * R0) for a in [i * math.pi / 2 / 9 for i in range(10)]] + [p for p, _ in keep] + tail, STEP)
for _ in range(46): road = [road[0]] + [((a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4) for a, b, c in zip(road, road[1:], road[2:])] + [road[-1]]
def bend(p, i): a, b, c = p[max(0, i - 3)], p[i], p[min(len(p) - 1, i + 3)]; A = math.dist(a, b); B = math.dist(b, c); C = math.dist(a, c); s = abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; return A * B * C / (4 * s + 1e-9)
for _ in range(900):  # bends tighter than 85 metres are eased, the others stay as they are
    tight = {k for i in range(8, len(road) - 3) if bend(road, i) < 85 for k in range(max(6, i - 5), min(len(road) - 1, i + 6))}
    if not tight: break
    road = [((road[i - 1][0] + 2 * road[i][0] + road[i + 1][0]) / 4, (road[i - 1][1] + 2 * road[i][1] + road[i + 1][1]) / 4) if i in tight else road[i] for i in range(len(road))]
road = resample(road, STEP)
line = [(QX + 260 + i * STEP, 10) for i in range((SEA - 260) // STEP, 0, -1)] + road; r = resample(line, STEP); n = len(r)
# where the pieces of the real road ended up (metres of the real road -> metres of the route)
def where(m):
    i = min(range(len(run)), key=lambda k: abs(run[k] - m)); g = SEA + m * .955; return min((k for k in range(n) if abs(k * STEP - g) < 500), key=lambda k: math.dist(r[k], xy[i])) * STEP
real = {'rock0': 331, 'rock1': 934, 'pasteur0': 983, 'pasteur1': 1479, 'capdail': 1601, 'corniche': 3584, 'eze': 4501, 'estel0': 5619, 'estel1': 6261, 'liberte': 7150, 'beaulieu': 9096, 'saintjean': 11269, 'villefranche': 11799, 'descent': 12713}
m = {'quay': 4370, **{k: where(v) for k, v in real.items()}}
def rad(i): a, b, c = r[i - 3], r[i], r[i + 3]; A = math.dist(a, b); B = math.dist(b, c); C = math.dist(a, c); s = abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; return A * B * C / (4 * s + 1e-9)
T = sorted((round(rad(i)), i * STEP) for i in range(3, n - 3)); print('points', n, 'length', (n - 1) * STEP, 'marks', m, '\ntightest', T[:14])
json.dump({'step': STEP, 'marks': m, 'len': (n - 1) * STEP, 'pts': [[round(-x, 1), round(y, 1)] for x, y in r]}, open(os.path.join(H, '..', '..', 'public', 'assets', 'data', 'route_monaco.json'), 'w'), separators=(',', ':'))
