# Joins real roads of Dubai into the game's route: the northern runway of the airport and Al Ittihad Road; the Garhoud Bridge;
# Sheikh Zayed Road, the boulevard around the tallest tower and Financial Centre Street; and Al Qudra Street in the dunes.
# Each piece keeps its real shape and direction. Only the kilometres between them are left out: the pieces are moved together.
# dubai.json holds [longitude, latitude] points of those roads from OpenStreetMap, (c) OpenStreetMap contributors, ODbL.
# Out: public/assets/data/route_dubai.json and dubai_shift.json (where each piece was moved to, for tools/cities).
# Run: python3 tools/routes/dubai.py
import json, math, os
H = os.path.dirname(os.path.abspath(__file__)); J = json.load(open(os.path.join(H, 'dubai.json'))); STEP = 10; ORDER = ['airport', 'garhoud', 'downtown', 'desert']; GAPS = {'garhoud': 60, 'downtown': 170, 'desert': 330}
lo0, la0 = J['airport'][0]; kx = 111320 * math.cos(math.radians(25.2)); ky = 111132; xy = lambda l: [((lo - lo0) * kx, (la - la0) * ky) for lo, la in l]
line = []; shift = {}; marks0 = {}
for n in ORDER:
    p = xy(J[n]); d = (0, 0)
    if line:
        a, b = line[-4], line[-1]; l = math.dist(a, b); g = GAPS[n]; to = (b[0] + (b[0] - a[0]) / l * g, b[1] + (b[1] - a[1]) / l * g)
        if n == 'desert': to = (to[0] + 150, to[1] + 20)  # the road bends towards the dunes
        d = (to[0] - p[0][0], to[1] - p[0][1])
    shift[n] = [round(d[0] / kx, 7), round(d[1] / ky, 7)]; p = [(x + d[0], y + d[1]) for x, y in p]; marks0[n] = p[0]; line += p
def resample(p, d):
    o = [p[0]]; left = d
    for a, b in zip(p, p[1:]):
        L = math.dist(a, b); t = left
        while t <= L: o.append((a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L)); t += d
        left = t - L
    return o
def rad(p, i): a, b, c = p[max(0, i - 3)], p[i], p[min(len(p) - 1, i + 3)]; A = math.dist(a, b); B = math.dist(b, c); C = math.dist(a, c); s = abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; return A * B * C / (4 * s + 1e-9)
road = resample(line, STEP)
for _ in range(60): road = [road[0]] + [((a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4) for a, b, c in zip(road, road[1:], road[2:])] + [road[-1]]
for _ in range(2500):  # bends tighter than 120 metres are eased, the others stay as they are
    tight = {k for i in range(3, len(road) - 3) if rad(road, i) < 120 for k in range(max(1, i - 6), min(len(road) - 1, i + 7))}
    if not tight: break
    road = [((road[i - 1][0] + 2 * road[i][0] + road[i + 1][0]) / 4, (road[i - 1][1] + 2 * road[i][1] + road[i + 1][1]) / 4) if i in tight else road[i] for i in range(len(road))]
r = resample(road, STEP); n = len(r)
near = lambda k, lo, la: min(range(n), key=lambda i: math.dist(r[i], ((lo - lo0 + shift[k][0]) * kx, (la - la0 + shift[k][1]) * ky))) * STEP
P = {'runwayEnd': ('airport', 55.34662, 25.26672), 'ittihad': ('airport', 55.3374, 25.2645), 'airportroad': ('airport', 55.3377, 25.2578), 'garhoud': ('garhoud', 55.3407, 25.2400), 'garhoudA': ('garhoud', 55.3394, 25.2352), 'garhoudB': ('garhoud', 55.3355, 25.2306), 'garhoudEnd': ('garhoud', 55.331934, 25.22755), 'tradecentre': ('downtown', 55.285135, 25.226081), 'emirates': ('downtown', 55.2800, 25.2185), 'szrEnd': ('downtown', 55.274532, 25.2106), 'boulevard': ('downtown', 55.2745, 25.1995), 'lake': ('downtown', 55.2745, 25.1908), 'mall': ('downtown', 55.2805, 25.1945), 'financial': ('downtown', 55.2851, 25.1972), 'd71end': ('downtown', 55.293712, 25.188544), 'qudra': ('desert', 55.311278, 24.995664), 'qudraMid': ('desert', 55.3335, 24.977), 'qudraEnd': ('desert', 55.3405, 24.9640)}
m = {k: near(*v) for k, v in P.items()}; T = sorted((round(rad(r, i)), i * STEP) for i in range(3, n - 3)); print('points', n, 'length', (n - 1) * STEP, '\nmarks', m, '\nshift', shift, '\ntightest', T[:8])
json.dump({'step': STEP, 'marks': m, 'len': (n - 1) * STEP, 'pts': [[round(-x, 1), round(y, 1)] for x, y in r]}, open(os.path.join(H, '..', '..', 'public', 'assets', 'data', 'route_dubai.json'), 'w'), separators=(',', ':')); json.dump(shift, open(os.path.join(H, 'dubai_shift.json'), 'w'))
if os.environ.get('PLOT'):
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    F, a = plt.subplots(figsize=(13, 13)); a.plot(*zip(*r), '-'); [a.text(*r[k * 10], f'{k*100}', fontsize=7) for k in range(0, n // 10)]; a.plot(*zip(*line), 'r.', ms=2); a.set_aspect(1); a.grid(); F.tight_layout(); F.savefig('/tmp/p.jpg', dpi=60)
