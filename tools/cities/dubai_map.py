# Dubai is three pieces of the real map, moved together (tools/routes/dubai.py). This moves everything on the map with them and
# keeps what lies near the road. In: roads.json, build.json, land.json from fetch_osm.py, unpacked into the folder given.
# Out: map/dubai_*.json.gz for build_city.py, map/dubai.osm.gz for Blosm (tools/cities/blosm_city.py), map/dubai_air.json.gz: the airfield.
# Run: python3 tools/cities/dubai_map.py <folder>
import sys, json, gzip, os, re
import numpy as np
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Polygon, Point
from shapely.ops import linemerge, polygonize, unary_union
from xml.sax.saxutils import quoteattr
from frame import Frame, HERE
SRC = sys.argv[1]; f = Frame('dubai'); SH = json.load(open(os.path.join(HERE, '..', 'routes', 'dubai_shift.json')))
SPAN = {'airport': (0, 6560), 'garhoud': (6520, 8385), 'downtown': (8385, 16310), 'desert': (16310, 21040)}
def piece(lo, la): return 'desert' if la < 25.05 else 'garhoud' if 25.215 < la < 25.2425 and 55.315 < lo < 55.347 else 'downtown' if la < 25.229 and lo < 55.302 else 'airport' if la > 25.23 and (lo > 55.3470 or la > 25.2530) else None
T = cKDTree(f.P); dec = lambda l: np.array(l, float).reshape(-1, 2).cumsum(0) / 1e6
def moved(P, far):  # the line in the game's lon/lat, or None when it is too far from its piece of road
    k = piece(*P.mean(0)) or piece(*P[0])
    if not k: return None
    Q = P + np.array(SH[k]); W = f.world(*Q.T); d, i = T.query(W); j = np.argmin(d); a, b = SPAN[k]; s = i[j] * f.d
    return Q if d[j] < (far[k] if isinstance(far, dict) else far) and a - 40 <= s <= b + 40 else None
enc = lambda P: (lambda q: [int(q[0][0]), int(q[0][1])] + [int(v) for v in np.diff(q, axis=0).ravel()])(np.round(P * 1e6).astype(int))
load = lambda n: json.load(open(os.path.join(SRC, n + '.json'))); save = lambda n, d: gzip.open(os.path.join(HERE, 'map', n), 'wt', compresslevel=9).write(json.dumps(d, separators=(',', ':'), ensure_ascii=False))
def rings(m):  # outer and inner rings of a relation
    o = {}
    for role, ref, g in m:
        if len(g) >= 4: o.setdefault('inner' if role == 'inner' else 'outer', []).append(LineString(dec(g)))
    R = {}
    for k, l in o.items(): R[k] = [np.array(p.exterior.coords) for p in polygonize(unary_union(l))]
    return R.get('outer', []), R.get('inner', [])
HOUSE = {'airport': 1500, 'garhoud': 1000, 'downtown': 1700, 'desert': 900}
# ---------- streets
o = []
for e in load('roads'):
    if 'highway' not in e['t']: continue
    if 'p' in e: q = moved(np.array([e['p']]) / 1e6, 480); o.append(['n', e['t'], enc(q)]) if q is not None else 0
    elif 'g' in e: q = moved(dec(e['g']), 480); o.append(['w', {k: v for k, v in e['t'].items() if k in ('highway', 'name:en', 'name', 'oneway', 'junction', 'bridge', 'tunnel', 'layer', 'service', 'area')}, enc(q)]) if q is not None and len(q) > 1 else 0
save('dubai_roads.json.gz', o); print('streets', len(o))
# ---------- houses: the outlines for the game, everything with its parts for Blosm
o = []; X = ['<?xml version="1.0" encoding="UTF-8"?>\n<osm version="0.6" generator="dubai_map.py">']; nid = 0; N = []; W = []; R = []; wid = 0
def way(P, tags):
    global nid, wid
    ids = []
    for lo, la in P[:-1] if np.allclose(P[0], P[-1]) else P: nid += 1; N.append(f'<node id="{nid}" lat="{la:.7f}" lon="{lo:.7f}" version="1"/>'); ids.append(nid)
    if len(ids) < 3: return None
    wid += 1; W.append(f'<way id="{wid}" version="1">' + ''.join(f'<nd ref="{i}"/>' for i in ids + ids[:1]) + ''.join(f'<tag k={quoteattr(k)} v={quoteattr(str(v))}/>' for k, v in tags.items()) + '</way>'); return wid
num = lambda v: float(re.sub(r'[^0-9.]', '', str(v).split(';')[0]) or 0)
for e in load('build'):
    t = e['t']; part = 'building:part' in t and 'building' not in t
    if t.get('building') in ('no', 'demolished', 'roof') and not part: continue
    if 'g' in e and len(e['g']) >= 8: outer, inner = [dec(e['g'])], []
    elif 'm' in e: outer, inner = rings([m for m in e['m'] if m[0] != 'part'])
    else: continue
    q = [moved(p, HOUSE) for p in outer]; q = [p for p in q if p is not None and len(p) > 3]
    if not q: continue
    k = piece(*outer[0].mean(0)); hs = [p + np.array(SH[k]) for p in inner if len(p) > 3]
    if not part and 'height' not in t and 'building:levels' not in t:  # most houses on the map have no height: a likely one for its size and place, always the same for the same house
        w0 = f.world(*q[0].T); a = Polygon(w0).area; u = e['i'] * 2654435761 % 2 ** 32 / 2 ** 32; dd = T.query(w0)[0].min()
        t['height'] = round(4.4 + u * 2 if k == 'desert' else (70 + 95 * u if dd < 130 and a > 500 else 24 + 40 * u if a > 900 else 11 + 17 * u if a > 260 else 7.6 + (u > .7) * 3.4) if k == 'downtown' else 10 + 7 * u if a > 2600 else 14 + 16 * u if a > 620 else 7.6 + (u > .55) * 3.4, 1)
    if not part: o.append(['w', t, enc(q[0])] if len(q) == 1 else ['r', t, [enc(p) for p in q]])
    # Blosm: far away only what is tall enough to be seen
    w = f.world(*q[0].T); d = T.query(w)[0].min(); h = max(num(t.get('height', 0)), num(t.get('building:levels', 0)) * 3.4)
    if d > 520 and h < 40 and not part: continue
    tg = {a: b for a, b in t.items() if a.startswith(('building', 'roof', 'height', 'min_height', 'name:en', 'amenity', 'religion', 'aeroway'))}
    if hs and len(q) == 1:
        a = way(q[0], {}); b = [way(p, {}) for p in hs]; wid += 1; R.append(f'<relation id="{wid}" version="1"><member type="way" ref="{a}" role="outer"/>' + ''.join(f'<member type="way" ref="{i}" role="inner"/>' for i in b if i) + '<tag k="type" v="multipolygon"/>' + ''.join(f'<tag k={quoteattr(k)} v={quoteattr(str(v))}/>' for k, v in tg.items() if k != 'type') + '</relation>')
    else: [way(p, tg) for p in q]
save('dubai_build.json.gz', o); la = [f.la - .16, f.la + .03]
with gzip.open(os.path.join(HERE, 'map', 'dubai.osm.gz'), 'wt', compresslevel=9) as z: z.write('\n'.join(X + N + W + R + ['</osm>']))
print('houses', len(o), 'for Blosm', len(W), 'ways', len(R), 'relations')
# ---------- parks, water, trees, shops; the airfield; the metro line
o = []; air = []; wet2 = []; BR = {k: LineString(f.P[int(a / f.d):int(b / f.d) + 2]) for k, (a, b) in SPAN.items()}; REACH = {'airport': 500, 'garhoud': 2300, 'downtown': 1500, 'desert': 1200}
for e in load('land'):
    t = e['t']
    if 'p' in e: q = moved(np.array([e['p']]) / 1e6, 480); o.append(['n', t, enc(q)]) if q is not None else 0; continue
    wet = t.get('natural') == 'water' or 'waterway' in t; far = 2600 if wet else 1500 if 'aeroway' in t else 800
    if 'g' in e: L = [dec(e['g'])]; H = []
    elif 'm' in e: L, H = rings(e['m'])
    else: continue
    if t.get('natural') == 'water':  # the creek is longer than any piece of the map: each piece keeps what lies beside its own road
        for l in L:
            if len(l) < 4: continue
            for k in SPAN:
                g = Polygon(f.world(*(l + np.array(SH[k])).T)).buffer(0)
                for h in H: g = g.difference(Polygon(f.world(*(h + np.array(SH[k])).T)).buffer(0)) if len(h) > 3 else g
                g = g.intersection(BR[k].buffer(REACH[k])); g = g.difference(unary_union([BR[j].buffer(420 if j != k else 0) for j in SPAN if j != k]))
                for p in getattr(g, 'geoms', [g]):
                    if p.geom_type == 'Polygon' and p.area > 200: p = p.simplify(.6); wet2.append([np.round(r.coords, 1).ravel().tolist() for r in [p.exterior, *p.interiors]])
    q = [p for p in (moved(p, far) for p in L) if p is not None]
    if not q: continue
    k = piece(*L[0].mean(0)); hs = [p + np.array(SH[k]) for p in H] if k else []
    if 'aeroway' in t or t.get('railway') in ('subway', 'light_rail'):
        w = num(t.get('width', 0)); air += [[t.get('aeroway') or 'metro', w, np.round(f.world(*p.T), 1).ravel().tolist(), t.get('ref', ''), t.get('name:en', '')] for p in q]
        continue
    o.append(['w', t, enc(q[0])] if len(q) == 1 and not hs else ['r', t, [enc(p) for p in q], [enc(p) for p in hs]])
# the creek is open to the sea, so the map only has its shore: a line with the water on its right hand
coast = [dec(e['g']) for e in load('land') if e['t'].get('natural') == 'coastline' and 'g' in e]
for k in SPAN:
    C = [LineString(f.world(*(c + np.array(SH[k])).T)) for c in coast]; R = BR[k].buffer(REACH[k]).difference(unary_union([BR[j].buffer(420) for j in SPAN if j != k])); C = [c for c in C if c.intersects(R)]
    if not C: continue
    seg = np.array([[*a, *b] for c in C for a, b in zip(c.coords, c.coords[1:])])
    for p in polygonize(unary_union([g.boundary for g in getattr(R, 'geoms', [R])] + C)):
        q = p.representative_point()
        if p.area < 300 or not R.contains(q): continue
        a, b = seg[:, :2], seg[:, 2:]; u = b - a; t = np.clip((([q.x, q.y] - a) * u).sum(1) / np.maximum((u * u).sum(1), 1e-9), 0, 1); d = np.hypot(*([q.x, q.y] - a - u * t[:, None]).T); j = np.argmin(d); x, y = u[j]; side = x * (q.y - a[j, 1]) - y * (q.x - a[j, 0])
        if side > 0: p = p.simplify(.6); wet2.append([np.round(r.coords, 1).ravel().tolist() for r in [p.exterior, *p.interiors]]); print('creek', k, round(p.area))  # x runs to the west here, so right and left change places
save('dubai_land.json.gz', o); save('dubai_air.json.gz', air); save('dubai_water.json.gz', wet2); print('land', len(o), 'airfield', len(air)); os.system(f'ls -la {HERE}/map/dubai*')
