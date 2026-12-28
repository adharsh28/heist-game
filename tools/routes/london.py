# Turns the real road along the north bank of the Thames (The Highway, Tower Hill, Thames Street, Victoria Embankment,
# Millbank, Grosvenor Road, Chelsea Embankment, Cheyne Walk), driven from east to west, into the game's route file.
# london.json holds [longitude, latitude] points of that road from OpenStreetMap, (c) OpenStreetMap contributors, ODbL.
# Run: python3 tools/routes/london.py
import json, math, os
H = os.path.dirname(os.path.abspath(__file__)); P = json.load(open(os.path.join(H, 'london.json'))); STEP = 10
lo0, la0 = P[0]; kx = 111320 * math.cos(math.radians(51.5)); ky = 111132
xy = [((lo - lo0) * kx, (la - la0) * ky) for lo, la in P]
def resample(p, d):
    o = [p[0]]; left = d
    for a, b in zip(p, p[1:]):
        L = math.dist(a, b); t = left
        while t <= L: o.append((a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L)); t += d
        left = t - L
    return o
def rad(p, i): a, b, c = p[max(0, i - 3)], p[i], p[min(len(p) - 1, i + 3)]; A = math.dist(a, b); B = math.dist(b, c); C = math.dist(a, c); s = abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; return A * B * C / (4 * s + 1e-9)
road = resample(xy, STEP)
for _ in range(60): road = [road[0]] + [((a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4) for a, b, c in zip(road, road[1:], road[2:])] + [road[-1]]
for _ in range(2500):  # bends tighter than 130 metres are eased, the others stay as they are
    tight = {k for i in range(3, len(road) - 3) if rad(road, i) < 130 for k in range(max(1, i - 6), min(len(road) - 1, i + 7))}
    if not tight: break
    road = [((road[i - 1][0] + 2 * road[i][0] + road[i + 1][0]) / 4, (road[i - 1][1] + 2 * road[i][1] + road[i + 1][1]) / 4) if i in tight else road[i] for i in range(len(road))]
r = resample(road, STEP); n = len(r)
near = lambda lo, la: min(range(n), key=lambda k: math.dist(r[k], ((lo - lo0) * kx, (la - la0) * ky))) * STEP
places = {'tower': (-.0755, 51.5086), 'londonbridge': (-.0877, 51.5090), 'southwark': (-.0943, 51.5105), 'millennium': (-.0985, 51.5105), 'blackfriars': (-.1043, 51.5109), 'temple': (-.1115, 51.5110), 'waterloo': (-.1175, 51.5097), 'hungerford': (-.1216, 51.5068), 'westminster': (-.1235, 51.5010), 'parliament': (-.1246, 51.4995), 'lambeth': (-.1240, 51.4945), 'tate': (-.1272, 51.4910), 'vauxhall': (-.1278, 51.4885), 'chelseabridge': (-.1500, 51.4852), 'albert': (-.1667, 51.4829), 'battersea': (-.1724, 51.4819)}
m = {k: near(*v) for k, v in places.items()}; T = sorted((round(rad(r, i)), i * STEP) for i in range(3, n - 3))
print('points', n, 'length', (n - 1) * STEP, '\nmarks', m, '\ntightest', T[:8])
json.dump({'step': STEP, 'marks': m, 'len': (n - 1) * STEP, 'pts': [[round(-x, 1), round(y, 1)] for x, y in r]}, open(os.path.join(H, '..', '..', 'public', 'assets', 'data', 'route_london.json'), 'w'), separators=(',', ':'))
