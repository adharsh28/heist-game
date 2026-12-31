# Which stretches of the Dubai route have a city beside them, and how far it reaches: writes plan_dubai.json (for build_city.py) and prints the
# table that public/js/dubai.js uses. A stretch reaches less far where the road bends and its land would lie on top of another stretch.
# Run: python3 tools/cities/plan_dubai.py
import json, os
import numpy as np
from shapely.geometry import Polygon, LineString
from shapely.ops import unary_union
from frame import Frame, HERE
L = 120; f = Frame('dubai'); EDGE, FRONT = 12.4, 19.5; AVES = [[0, 12.2, 7.1], [60, 5, 7], [120, 5.6, 8], [180, 5.6, 8], [240, 5, 7], [300, 5, 7]]; TOP = [0, 88, 146, 208, 268, 320]
HOLD = [[5923, 5971, 12.3, 36], [9703, 9751, 12.3, 36], [13543, 13591, 12.3, 36], [8067 - 33, 8067 + 19, 12.3, 26]]
CITY = [i for i in range(46, 134) if i not in range(59, 66) and i not in (69, 70)]
at = lambda s, x: f.at(np.atleast_1d(s), np.atleast_1d(x))
def cell(i, x0, x1):
    s = np.linspace(i * L, i * L + L, 9); x = np.linspace(x0, x1, 8); return Polygon(np.vstack([at(s, np.full(9, x0)), at(np.full(8, s[-1]), x)[1:], at(s[::-1], np.full(9, x1))[1:], at(np.full(8, s[0]), x[::-1])[1:-1]]))
def rough(i, xs, k):
    for d in range(-40, 161, 20):
        for x in xs:
            s = np.clip(i * L + d, 4, f.len - 4); a, b, c, e = at(s - 2, x)[0], at(s + 2, x)[0], at(s, x + 3)[0], at(s, x)[0]; u, v = b - a, c - e
            if np.hypot(*u) / 4 < .5 or abs(u @ v) / np.hypot(*u) / np.hypot(*v) > k: return True
    return False
road = [LineString(f.P[max(0, i * 12 - 3):i * 12 + 16]).buffer(38, cap_style='flat') for i in range(f.n // 12 + 1)]; land = {}; LAST = []; C = [None] * (int(f.len) // L + 1)
for i in range(len(C)):
    if i not in CITY: LAST.append(0); continue
    k = 5
    while k > 1:
        c = cell(i, EDGE, TOP[k])
        far = [road[j] for j in range(len(road)) if abs(j - i) > 3] + [land[j] for j in land if j < i - 1]
        if not rough(i, [TOP[k], TOP[k] - 40, TOP[k - 1]], .45) and c.is_valid and sum(c.intersection(g).area for g in far if g.intersects(c)) < 60: break
        k -= 1
    land[i] = cell(i, EDGE, TOP[k]).buffer(0); LAST.append(k); C[i] = [i, 'city', 1, 1, EDGE, TOP[k], int(rough(i, [40, 52, 66], .5)), k]
json.dump(dict(edge=EDGE, front=FRONT, len=f.len, n=len(C), cw=4.8, cp=1.6, lim=5, aves=AVES, hold=HOLD, blocks=[], stations=[{'s': h[0] + 17, 'x': 19.2} for h in HOLD[:3]], C=C), open(os.path.join(HERE, 'plan_dubai.json'), 'w'), separators=(',', ':'))
print(''.join(map(str, LAST))); print('km2', round(sum(g.area for g in land.values()) / 1e6, 2))
