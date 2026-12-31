# Turns the real map into the city beside each road: streets, junctions, houses, parks, crossings, traffic lights, parked cars, places for a garage.
# In:  map/<place>_roads|build|land.json.gz  (c) OpenStreetMap contributors, ODbL. Fetched from an Overpass server around the route (see README).
#      plan_<place>.json: what the game already has along its road (police stations, bridges, the auction house).
# Out: public/assets/data/city_<place>.json, everything as [s, x] in tenths of a metre: s along the main road, x to its right.
# Run: pip install numpy scipy shapely, then python3 tools/cities/build_city.py [place ...]
import sys, json, gzip, math, os, collections
import numpy as np
from shapely.geometry import Polygon, LineString, Point, MultiPolygon, box
from shapely.ops import unary_union, linemerge, polygonize, nearest_points
from shapely.strtree import STRtree
from shapely import make_valid, set_precision
from shapely.prepared import prep
from frame import Frame, HERE, DATA
L = 120
# kind of road: number, half width of the roadway, pavement, may cars drive there
ROAD = {'motorway': (6, 6.6, 2.2, 1), 'trunk': (6, 6.6, 2.4, 1), 'primary': (5, 6.2, 2.4, 1), 'secondary': (4, 5.6, 2.2, 1), 'tertiary': (3, 4.8, 2.0, 1), 'unclassified': (2, 4.2, 1.8, 1), 'residential': (2, 4.2, 1.8, 1), 'living_street': (1, 3.4, 1.0, 1), 'service': (0, 2.9, .5, 1), 'pedestrian': (-1, 3.0, .6, 0)}
CFG = {'london': dict(last=99, floors=(4, 6), fill=0, shops=.5, park=.62, hand=-1), 'mumbai': dict(last=97, floors=(3, 7), fill=1, shops=.75, park=.6, hand=-1, small=12), 'monaco': dict(last=999, floors=(3, 6), fill=0, shops=.45, park=.6, hand=1), 'alps': dict(last=999, floors=(2, 3), fill=1, shops=.4, park=.4, hand=1), 'dubai': dict(last=999, floors=(2, 4), fill=0, shops=.55, park=.6, hand=1)}
dec = lambda l: np.array(l, float).reshape(-1, 2).cumsum(0) / 1e6
class RNG:
    def __init__(s, n): s.r = np.random.RandomState(n)
    def __call__(s, a=0, b=1): return a + (b - a) * s.r.rand()
def polys(g):
    if g is None or g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in polys(q)]
def lines(g):
    if g is None or g.is_empty: return []
    if g.geom_type == 'LineString': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in lines(q)]
def build(place):
    print('==', place); C = CFG[place]; f = Frame(place); plan = json.load(open(os.path.join(HERE, f'plan_{place}.json'))); f.grid(-50, 460); rnd = RNG(7)
    load = lambda n: json.load(gzip.open(os.path.join(HERE, 'map', f'{place}_{n}.json.gz'))); W = lambda l: f.world(*dec(l).T); at = lambda s, x: f.at(np.atleast_1d(s), np.atleast_1d(x))
    edge, front = plan['edge'], plan['front']; real = {c[0]: dict(join=c[2], x0=edge if c[2] else c[4], x1=c[5]) for c in plan['C'] if c and c[1] == 'city' and c[0] < C['last']}
    def cell(s0, s1, x0, x1, n=9):  # a piece of the bent grid as a shape in the world
        s = np.linspace(s0, s1, n); x = np.linspace(x0, x1, max(2, int((x1 - x0) / 14) + 1)); P = np.vstack([at(s, np.full(n, x0)), at(np.full(len(x), s1), x)[1:], at(s[::-1], np.full(n, x1))[1:], at(np.full(len(x), s0), x[::-1])[1:-1]]); p = Polygon(P); return p if p.is_valid else p.buffer(0)
    cells = {i: cell(i * L, i * L + L, q['x0'], q['x1']) for i, q in real.items()}; R = unary_union([c.buffer(.02) for c in cells.values()]).buffer(-.02); F = unary_union([cell(i * L, i * L + L, q['x0'], front if q['join'] else q['x0'] + 2) for i, q in real.items()])
    hold = [cell(h[0], h[1], max(h[2], edge), h[3], 5) for h in plan['hold']] + [cell(b[0], b[1], b[2], b[3], 5) for b in plan['blocks']]
    # garages of the crew in the back streets get a new place, so theirs is not kept free; everything beside the main road is
    keep = [k for k, h in zip(hold, plan['hold'] + plan['blocks']) if h[2] < front + 12 or h in plan['blocks']]; H = unary_union(keep) if keep else Polygon()
    print('region', round(R.area / 1e6, 2), 'km2', len(real), 'pieces')
    # ---------- streets
    raw = []; signals = []; cross = []; region = prep(R.buffer(5)); names = ['']; nid = {'': 0}; ways = []
    for e in load('roads'):
        t = e[1]
        if e[0] == 'n':
            p = Point(W(e[2])[0])
            if region.contains(p): (signals if t.get('highway') == 'traffic_signals' else cross if t.get('highway') == 'crossing' else []).append(p)
            continue
        h = (t.get('highway') or '').replace('_link', '')
        if h not in ROAD or t.get('tunnel') in ('yes', 'building_passage', 'avalanche_protector') or t.get('area') == 'yes' or h == 'service' and t.get('service') in ('parking_aisle', 'driveway', 'drive-through', 'emergency_access') or t.get('layer', '0')[:1] == '-' or h in ('motorway', 'trunk') and t.get('bridge') == 'yes' and place != 'london': continue
        P = W(e[2])
        if len(P) < 2: continue
        g = LineString(P)
        if not region.intersects(g): continue
        n = t.get('name:en') or t.get('name') or ''; ow = 1 if t.get('oneway') == 'yes' or t.get('junction') == 'roundabout' else -1 if t.get('oneway') == '-1' else 0; ways.append((g.simplify(.35), h, n, ow))
    # the main road itself is drawn by the game: leave out whatever runs along with it
    cut = []
    for g, h, n, ow in ways:
        for q in lines(g.segmentize(12).intersection(R.difference(H.buffer(1.2)) if not H.is_empty else R)):
            c = np.array(q.coords); sx, er = f.back(c); keepi = []
            for i in range(len(c) - 1):
                m = (sx[i] + sx[i + 1]) / 2; d = sx[i + 1] - sx[i]; along = abs(d[0]) > abs(d[1]) * 1.25; join = real.get(int(m[0] // L), {}).get('join'); keepi.append(not (join and along and m[1] < front + 4.5) and er[i] < 1)
            i = 0
            while i < len(keepi):
                if not keepi[i]: i += 1; continue
                j = i
                while j < len(keepi) and keepi[j]: j += 1
                if j > i: cut.append((LineString(c[i:j + 1]), h, n, ow))
                i = j
    # streets that stop just short of the main road are led up to it; the same for loose ends near other streets
    ext = []
    for g, h, n, ow in cut:
        c = [tuple(p) for p in g.coords]
        for e in (0, -1):
            sx, _ = f.back([c[e]]); s, x = sx[0]; q = real.get(int(s // L))
            if q and q['join'] and edge + .3 < x < front + 9 and h not in ('service', 'pedestrian') and not H.buffer(3).contains(Point(c[e])): p = tuple(at(s, edge - .5)[0]); c = [p] + c if e == 0 else c + [p]
        ext.append((LineString(c), h, n, ow))
    # where the real streets end and other streets of the game go on: a street that joins them
    links = []; ids = sorted(real); C0 = {c[0]: c for c in plan['C'] if c}; av = plan['aves']; tree = STRtree([g for g, h, *_ in ext if ROAD[h][3] and h != 'service']); base = [g for g, h, *_ in ext if ROAD[h][3] and h != 'service']
    for i in ids:
        for d in (-1, 1):
            o = C0.get(i + d)
            if i + d in real or not o: continue
            ks = range(o[3], o[7] + 1) if o[1] == 'city' else [len(av) - 1]; b = (i + (d > 0)) * L; done = []
            for k in ks:
                x = av[k][0]
                if not real[i]['x0'] + 6 < x < real[i]['x1'] - 4 or len(done) > 2: continue
                p = at(b, x)[0]; a = at(b - d * 16, x)[0]; near = sorted(range(len(base)), key=lambda q: base[q].distance(Point(a)))[:1]
                if not near or base[near[0]].distance(Point(a)) > 420:  # no street near: down to the main road
                    if real[i]['join'] and x < 130: ext.append((LineString([tuple(q) for q in np.vstack([at(b, x), at(b - d * 16, x), at(b - d * 44, x * .72), at(b - d * 66, x * .4), at(b - d * 74, edge - .5)])]), 'tertiary', '', 0)); links.append((b, k, d, tuple(p))); done.append(k)
                    continue
                z = nearest_points(base[near[0]], Point(a))[0]; ext.append((LineString([tuple(p), tuple(a), (z.x, z.y)]), 'tertiary', '', 0)); links.append((b, k, d, tuple(p))); done.append(k)
    print('ways', len(ways), 'pieces', len(ext), 'links', len(links))
    # one net: cut where lines cross, join what touches
    allg = [g for g, *_ in ext]; net = unary_union(allg); segs = lines(net); T = STRtree(allg); P2 = {}; key = lambda p: (round(p[0], 1), round(p[1], 1)); pts = []
    def node(p):
        k = key(p)
        if k in P2: return P2[k]
        P2[k] = len(pts); pts.append(p); return P2[k]
    E = []
    for g in segs:
        m = g.interpolate(.5, normalized=True); best = None
        for q in T.query(m.buffer(.6)):
            if allg[q].distance(m) < .3 and (best is None or ROAD[ext[q][1]][0] > ROAD[ext[best][1]][0]): best = q
        if best is None: continue
        o = ext[best]; c = list(g.coords); w = o[3]
        if w: s0 = allg[best].project(Point(c[0])); s1 = allg[best].project(Point(c[-1])); w = w if s1 > s0 else -w
        E.append([node(c[0]), node(c[-1]), o[1], o[2], w, c])
    # loose ends within 9 metres of another street are connected
    par = list(range(len(pts)))
    def root(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    deg = collections.Counter(); [deg.update((e[0], e[1])) for e in E]
    from scipy.spatial import cKDTree
    kt = cKDTree(np.array(pts)); 
    for a, b in kt.query_pairs(7.0):
        if deg[a] == 1 or deg[b] == 1 or np.hypot(*(np.array(pts[a]) - pts[b])) < 5.5: par[root(a)] = root(b)
    # crossings of two-lane streets come as four points close together: one junction
    for e in E:
        if LineString(e[5]).length < 9.5 and e[2] != 'pedestrian': par[root(e[0])] = root(e[1])
    grp = collections.defaultdict(list); [grp[root(a)].append(pts[a]) for a in range(len(pts))]; cen = {k: tuple(np.mean(v, 0)) for k, v in grp.items()}; G = []
    for a, b, h, n, w, c in E:
        A, B = root(a), root(b)
        if A == B and LineString(c).length < 30: continue
        c = [cen[A]] + [tuple(p) for p in c[1:-1] if math.dist(p, cen[A]) > 2.5 and math.dist(p, cen[B]) > 2.5] + [cen[B]]; G.append([A, B, h, n, w, c])
    # join pieces between junctions; take away short dead ends and islands
    for turn in range(6):
        inc = collections.defaultdict(list); [(inc[e[0]].append(k), inc[e[1]].append(k)) for k, e in enumerate(G) if e]
        for v, l in list(inc.items()):
            if len(l) != 2 or l[0] == l[1] or G[l[0]] is None or G[l[1]] is None: continue
            p, q = G[l[0]], G[l[1]]
            if v not in p[:2] or v not in q[:2] or p[2] != q[2] and {p[2], q[2]} & {'pedestrian'} or p[3] != q[3] and p[3] and q[3] or LineString(p[5]).length + LineString(q[5]).length > 420: continue
            if p[1] != v: p = [p[1], p[0], p[2], p[3], -p[4], p[5][::-1]]
            if q[0] != v: q = [q[1], q[0], q[2], q[3], -q[4], q[5][::-1]]
            if p[4] != q[4] or p[0] == q[1]: continue
            big = p if ROAD[p[2]][0] >= ROAD[q[2]][0] else q; G[l[0]] = [p[0], q[1], big[2], p[3] or q[3], p[4], p[5] + q[5][1:]]; G[l[1]] = None
            for k in inc[q[1]]:
                if k == l[1]: inc[q[1]][inc[q[1]].index(k)] = l[0]
        G = [e for e in G if e]; deg = collections.Counter(); [deg.update((e[0], e[1])) for e in G]
        def outer(v): sx = f.back([cen[v]])[0][0]; q = real.get(int(sx[0] // L)); return q is None or sx[1] < edge + 2.5 and q['join'] or any(math.dist(cen[v], l[3]) < 3 for l in links)
        G = [e for e in G if not (LineString(e[5]).length < (34 if e[2] == 'service' else 16) and (deg[e[0]] == 1 and not outer(e[0]) or deg[e[1]] == 1 and not outer(e[1])))]
    # where the area ends the streets are closed, so nothing passes from one to another there
    rim = R.boundary; k = 0
    for e in G:
        for j in (0, 1):
            v = e[j]; sx = f.back([cen[v]])[0][0]; q = real.get(int(sx[0] // L))
            if deg[v] > 1 and rim.distance(Point(cen[v])) < 2.8 and not (q and q['join'] and sx[1] < edge + 3) and not any(math.dist(cen[v], l[3]) < 3 for l in links): k += 1; cen['rim%d' % k] = cen[v]; e[j] = 'rim%d' % k
    # islands without a way to the main road or to the others
    par = {}; rt = lambda a: a if par.setdefault(a, a) == a else rt(par[a])
    sys.setrecursionlimit(20000)
    for e in G:
        if ROAD[e[2]][3]: par[rt(e[0])] = rt(e[1])
    size = collections.Counter(); out = set()
    for e in G: size[rt(e[0])] += LineString(e[5]).length
    def way(v): sx = f.back([cen[v]])[0][0]; q = real.get(int(sx[0] // L)); return bool(q and q['join'] and sx[1] < edge + 2.5)
    J1 = [(l, v) for l in links for v in par if math.dist(cen[v], l[3]) < 3]  # the road on the hill joins the towns
    for l, v in J1:
        for m, u in J1:
            if l[2] == 1 and m[2] == -1 and l[1] == m[1] and 0 < m[0] - l[0] < 4000 and not any(l[0] < o[0][0] < m[0] for o in J1): par[rt(v)] = rt(u)
    size.clear()
    for e in G: size[rt(e[0])] += LineString(e[5]).length
    for v in list(par): out.add(rt(v)) if way(v) else None
    # streets that are only reached from outside the area get a short link to the nearest one that is; the few that are too far from any are left out
    while True:
        lone = sorted({rt(v) for e in G for v in e[:2] if ROAD[e[2]][3]} - {rt(v) for v in out}, key=lambda r: (-size[r], str(r)))
        if not lone: break
        r0 = lone[0]; must = any(rt(v) == r0 for l, v in J1); far = 420 if must else 170; A = [v for v in par if rt(v) == r0 and rim.distance(Point(cen[v])) > 5] or [v for v in par if rt(v) == r0]; B = [v for v in par if rt(v) != r0 and rim.distance(Point(cen[v])) > 5]; best = None
        for a in A:
            for b in B:
                d = math.dist(cen[a], cen[b])
                if d < far and (best is None or d < best[0]) and R.buffer(1).contains(LineString([cen[a], cen[b]])) and not H.buffer(4).intersects(LineString([cen[a], cen[b]])): best = (d, a, b)
        if size[r0] > 200 or must:  # or straight down to the main road, if that is nearer
            for a in A:
                s, x = f.back([cen[a]])[0][0]; q = real.get(int(s // L)); u = 'main%d' % len(cen)
                if not (q and q['join'] and x < 130 and 8 < s % L < L - 8): continue
                p = tuple(at(s, edge - .5)[0]); g = LineString([cen[a], p]); d = g.length * 1.25
                if (best is None or d < best[0]) and not H.buffer(5).intersects(g) and not any(g.crosses(LineString(e[5])) for e in G): best = (d, a, u, p)
            if best and len(best) == 4: cen[best[2]] = best[3]; par[best[2]] = best[2]; out.add(best[2]); best = best[:3]
        if must and best is None and A and B: best = min(((math.dist(cen[a], cen[b]), a, b) for a in A for b in B), key=lambda q: q[0]); best = best if best[0] < 700 else None
        if best and (size[r0] > 120 or must): _, a, b = best; G.append([a, b, 'residential', '', 0, [cen[a], cen[b]]]); k = rt(b); size[k] += size[r0]; par[r0] = k; print('   linked', round(size[r0]), 'm with', round(best[0]), 'm')
        else: G = [e for e in G if rt(e[0]) != r0]; [par.pop(v) for v in [v for v in par if rt(v) == r0]]
    G = [e for e in G if ROAD[e[2]][3] or any(v in par for v in e[:2])]; used = sorted({v for e in G for v in e[:2]}, key=str); num = {v: k for k, v in enumerate(used)}
    print('junctions', len(used), 'streets', len(G), 'km', round(sum(LineString(e[5]).length for e in G) / 1000, 1))
    hw = lambda h: ROAD[h][1]; pw = lambda h: ROAD[h][2]; ln = [LineString(e[5]) for e in G]
    road = unary_union([g.buffer(hw(e[2]), quad_segs=5, cap_style='flat' if 0 else 'round') for g, e in zip(ln, G)]); road = road.buffer(2.6, quad_segs=4).buffer(-2.6, quad_segs=4); road = road.intersection(R).difference(H); wide = unary_union([g.buffer(hw(e[2]) + pw(e[2]), quad_segs=4) for g, e in zip(ln, G)])
    # ---------- parks, water, sand
    green = []; places = []; sand = []; pitch = []; trees = []; shops = []; wet = []
    kinds = lambda t: ('hospital' if t.get('amenity') in ('hospital', 'clinic') else 'school' if t.get('amenity') in ('school', 'college', 'university') else 'cinema' if t.get('amenity') == 'theatre' else 'church' if t.get('amenity') == 'place_of_worship' and t.get('religion') in (None, 'christian') else 'temple' if t.get('amenity') == 'place_of_worship' else 'museum' if t.get('tourism') in ('museum', 'gallery') else 'market' if t.get('amenity') == 'marketplace' else 'carpark' if t.get('amenity') == 'parking' and t.get('building') else 'park' if t.get('leisure') in ('park', 'garden') else 'pitch' if t.get('leisure') in ('stadium', 'pitch', 'sports_centre', 'golf_course') else 'station' if t.get('railway') == 'station' or t.get('building') == 'train_station' else '')
    def label(t, p, a=0):
        k = kinds(t); n = t.get('name:en') or t.get('name')
        if k and n and len(n) < 34 and region.contains(p) and not (k in ('park', 'pitch') and a < 900): places.append([k, n, p, a])
    for e in load('land'):
        t = e[1]
        if e[0] == 'n':
            p = Point(W(e[2])[0])
            if not region.contains(p): continue
            if t.get('natural') == 'tree': trees.append(p)
            elif t.get('shop') or t.get('amenity') in ('restaurant', 'cafe', 'fast_food', 'pub', 'bar', 'pharmacy', 'bank'): shops.append(p)
            label(t, p); continue
        for l in [e[2]] if e[0] == 'w' else e[2]:
            if len(l) < 8: continue
            g = Polygon(W(l)); g = g if g.is_valid else g.buffer(0)
            if g.is_empty or not region.intersects(g): continue
            for h in e[3] if e[0] == 'r' and len(e) > 3 else []:  # what lies inside but does not belong to it
                if len(h) >= 8: q = Polygon(W(h)); g = g.difference(q if q.is_valid else q.buffer(0))
            lu, le, na = t.get('landuse'), t.get('leisure'), t.get('natural')
            if na in ('beach', 'sand'): sand.append(g)
            elif na == 'water': wet.append(g)
            elif le == 'pitch' or le == 'track': pitch.append(g)
            elif le in ('park', 'garden', 'golf_course', 'playground', 'common') or lu in ('grass', 'recreation_ground', 'cemetery', 'village_green', 'meadow', 'forest', 'flowerbed', 'orchard') or na in ('scrub', 'grassland', 'wood', 'heath'): green.append(g)
            label(t, g.representative_point(), g.area)
    # ---------- houses
    noh = unary_union([wide, H.buffer(1.5), F]); B = []; shopT = STRtree(shops) if shops else None; free0 = R.buffer(-.6).difference(noh); fp = prep(free0)
    fl0, fl1 = C['floors']
    def style(t, a, s):
        lv = t.get('building:levels'); ht = t.get('height'); b = t.get('building', 'yes')
        try: h = float(str(ht).split()[0].replace('m', '')) if ht else float(str(lv).split(';')[0]) * 3.3 + 1.2 if lv else 0
        except ValueError: h = 0
        if not h:
            n = rnd(fl0, fl1 + .99) // 1; n = 1 if b in ('garage', 'garages', 'shed', 'hut', 'roof', 'kiosk', 'service', 'toilets') or a < 22 else max(1, n - 1) if a < 90 else n
            if place == 'mumbai': n = 2 + (rnd() < .5) if a < 110 else (rnd(14, 34) // 1 if rnd() < .10 and a > 260 and s > 4500 else n)
            if place == 'london' and b in ('house', 'terrace', 'residential') : n = 3 + (rnd() < .5)
            h = n * 3.3 + 1.0
        return min(h, {'london': 95, 'dubai': 900}.get(place, 150))
    for e in load('build'):
        t = e[1]
        for l in [e[2]] if e[0] == 'w' else e[2]:
            if len(l) < 8: continue
            g = Polygon(W(l)); g = g if g.is_valid else make_valid(g)
            for g in polys(g):
                if g.area < C.get('small', 20) or not fp.intersects(g): continue
                label(t, g.representative_point(), g.area); q = g.intersection(free0) if not fp.contains(g) else g
                for p in polys(q):
                    p = Polygon(p.exterior).simplify(.45)
                    if p.is_empty or p.geom_type != 'Polygon' or p.area < C.get('small', 20) or p.area < g.area * .16 or p.buffer(-1.0).is_empty: continue
                    c = p.representative_point(); sx = f.back([(c.x, c.y)])[0][0]; B.append([p, style(t, g.area, sx[0]), t, sx])
    # houses that lie on each other: keep the larger one
    B.sort(key=lambda b: -b[0].area); T = STRtree([b[0] for b in B]); drop = set()
    for i, b in enumerate(B):
        if i in drop: continue
        for j in T.query(b[0]):
            if j > i and j not in drop:
                o = b[0].intersection(B[j][0]).area
                if o > B[j][0].area * .5: drop.add(j)
                elif o > 2:
                    p = max(polys(B[j][0].difference(b[0].buffer(.05))), key=lambda q: q.area, default=None)
                    if p is None or p.area < 20: drop.add(j)
                    else: B[j][0] = Polygon(p.exterior)
    B = [b for i, b in enumerate(B) if i not in drop]; print('houses from the map', len(B), 'shops', len(shops), 'trees', len(trees))
    solidB = unary_union([b[0] for b in B]).buffer(.01); nature = unary_union([g.buffer(0) for g in green + pitch + sand + wet]) if green or pitch or sand or wet else Polygon()
    # where the map has no houses yet, simple ones are added along the streets
    if C['fill']:
        area = free0.difference(solidB.buffer(2.2)).difference(nature.buffer(1)); pr = prep(area); new = []; made = []
        for g, e in sorted(zip(ln, G), key=lambda q: -ROAD[q[1][2]][0]):
            if e[2] in ('pedestrian',) or g.length < 26: continue
            for side in (1, -1):
                d = 8 + rnd(0, 6)
                while d < g.length - 8:
                    wd = rnd(11, 19); dp = rnd(10, 15); p, q = g.interpolate(d), g.interpolate(min(g.length, d + wd)); ux, uy = q.x - p.x, q.y - p.y; u = math.hypot(ux, uy)
                    if u < 8: break
                    ux /= u; uy /= u; nx, ny = -uy * side, ux * side; o = hw(e[2]) + pw(e[2]) + .8; r = Polygon([(p.x + nx * o, p.y + ny * o), (q.x + nx * o, q.y + ny * o), (q.x + nx * (o + dp), q.y + ny * (o + dp)), (p.x + nx * (o + dp), p.y + ny * (o + dp))])
                    if pr.contains(r) and not any(r.intersects(m) for m in made[-60:]) and not any(r.intersects(made[k]) for k in range(0)): made.append(r.buffer(.4)); new.append(r)
                    d += u + (rnd(0, 1) < .3) * rnd(3, 9) + .5
        T = STRtree(new); bad = set()
        for i, r in enumerate(new):
            if i in bad: continue
            for j in T.query(r):
                if j > i and r.intersection(new[j]).area > .5: bad.add(j)
        for i, r in enumerate(new):
            if i not in bad: c = r.centroid; sx = f.back([(c.x, c.y)])[0][0]; B.append([r, style({'building': 'yes'}, r.area, sx[0]), {}, sx])
        print('houses added', len(new) - len(bad)); solidB = unary_union([b[0] for b in B]).buffer(.01)
    # ---------- garages the crew can use: 50 m of street with room beside it
    plots = []; BT = STRtree([b[0] for b in B]); rp = prep(R.buffer(-1)); cp = prep(unary_union([g.buffer(hw(e[2]) + .3) for g, e in zip(ln, G)])); lab = [];
    for k, (g, e) in enumerate(zip(ln, G)):
        if not ROAD[e[2]][3] or e[2] in ('service', 'living_street') or g.length < 58: continue
        d = 34
        while d < g.length - 22:
            for side in (1, -1):
                a, b, m = g.interpolate(d - 33), g.interpolate(d + 19), g.interpolate(d); ux, uy = b.x - a.x, b.y - a.y; u = math.hypot(ux, uy); ux /= u; uy /= u; mid = Point((a.x + b.x) / 2, (a.y + b.y) / 2)
                if u < 51.4 or g.distance(mid) > .7 or g.distance(Point(a.x + ux * 14, a.y + uy * 14)) > .7: continue
                # the garage opens towards where the street comes from, and stands on this side of it
                nx, ny = -uy * side, ux * side; o = hw(e[2]) + pw(e[2]) + .4; fwd = side * C['hand'] * 0 + 1; X = lambda t, w: (m.x + ux * t + nx * w, m.y + uy * t + ny * w); r = Polygon([X(-31, o - .2), X(17.6, o - .2), X(17.6, o + 10.6), X(-31, o + 10.6)])
                if not rp.contains(r) or cp.intersects(r) or H.intersects(r) or nature.intersects(r): continue
                p = X(0, o); sx = f.back([p])[0][0]; q = X(1, o); s2 = f.back([q])[0][0]
                # in the game's own building a garage has its street at the smaller x. left-handed ones are built mirrored by turning them round
                plots.append([sx[0], sx[1], math.atan2(uy, ux), k, side, r])
            d += 17
    # ---------- parked cars
    cars = []; zone = unary_union([H.buffer(2)] + [cell(c[0] * L - 1, c[0] * L + 1, 0, 460) for c in plan['C'] if c and False]); sigT = signals + cross; jn = [Point(cen[v]) for v in used]; JT = STRtree(jn); LT = STRtree(ln); KT = STRtree(sigT) if sigT else None
    for k, (g, e) in enumerate(zip(ln, G)):
        c = ROAD[e[2]][0]
        if c not in (1, 2, 3) or g.length < 36: continue
        for side in ((1, -1) if c == 3 or rnd() < .25 else ((1,) if rnd() < .5 else (-1,))):
            d = 11 + rnd(0, 4)
            while d < g.length - 11:
                bike = rnd() < (.24 if place == 'mumbai' else .20 if place == 'monaco' else .07); st = 1.15 if bike else 5.7 + rnd(0, .9)
                if rnd() < C['park'] * (1 if c < 3 else .6):
                    a, b = g.interpolate(d - .5), g.interpolate(d + .5); ux, uy = b.x - a.x, b.y - a.y; nx, ny = -uy * side, ux * side; o = hw(e[2]) - (1.05 if not bike else .95); p = (g.interpolate(d).x + nx * o, g.interpolate(d).y + ny * o); q = Point(p)
                    if road.contains(q.buffer(.7)) and not H.buffer(3).intersects(q) and all(jn[j].distance(q) > 11 for j in JT.query(q.buffer(12))) and (KT is None or all(sigT[j].distance(q) > 6.5 for j in KT.query(q.buffer(7)))) and R.buffer(-4).contains(q) and all(j == k or ln[j].distance(q) > (2.2 if bike else 3.4) for j in LT.query(q.buffer(4))):
                        n = 1 + int(rnd(0, 5)) if bike else 1  # scooters stand in rows, across the kerb
                        for z in range(n): w = z * 1.05; cars.append([p[0] + ux * w, p[1] + uy * w, math.atan2(uy, ux) + (math.pi / 2 * side if bike else 0 if (side > 0) == (C['hand'] < 0) or rnd() < .2 else math.pi), 1 if bike else 0, k])
                        d += (n - 1) * 1.05
                d += st
    print('garage plots', len(plots), 'parked', len(cars))
    # ---------- which walls face a street, and which have shops
    KNOWN = {'house': 2, 'terrace': 2, 'residential': 1, 'apartments': 1, 'office': 3, 'commercial': 3, 'retail': 4, 'hotel': 5, 'church': 6, 'cathedral': 6, 'chapel': 6, 'warehouse': 7, 'industrial': 7, 'garage': 7, 'garages': 7, 'school': 8, 'university': 8, 'hospital': 9, 'train_station': 10, 'temple': 6, 'mosque': 6}
    outB = collections.defaultdict(list); shapes = []; rd = road; walk = prep(road.buffer(6.5)); ST = STRtree(ln); nS = 0
    for p, h, t, sx in B:
        i = int(sx[0] // L)
        if i not in real: continue
        c = np.array(p.exterior.coords)[:-1]
        if p.exterior.is_ccw is False: c = c[::-1]
        if len(c) > 30: c = np.array(p.simplify(1.2).exterior.coords)[:-1]; c = c if Polygon(c).exterior.is_ccw else c[::-1]
        if len(c) < 3 or len(c) > 48: continue
        q, er = f.back(c)
        if er.max() > .5 or np.ptp(q[:, 0]) > 300: continue
        mask = 0; shop = shops and shopT.query(p.buffer(7)).size or 0
        for j in range(min(30, len(c))):
            a, b = c[j], c[(j + 1) % len(c)]; w = math.dist(a, b)
            if w < 4: continue
            m = (a + b) / 2; n = np.array([b[1] - a[1], a[0] - b[0]]) / w
            if walk.contains(Point(m + n * 1.5)): mask |= 1 << j
        kind = KNOWN.get(t.get('building'), 0); big = 0
        if mask:
            near = min((ROAD[G[z][2]][0] for z in ST.query(p.buffer(12))), default=0, key=lambda v: -v); shop = 1 if shop or kind == 4 or kind not in (2, 6, 7, 8, 9) and rnd() < C['shops'] * (.35 + .22 * near) else 0
        else: shop = 0
        if (t.get('amenity') == 'parking' or t.get('building') == 'parking') or not shop and p.area > 420 and mask and rnd() < (.10 if place == 'mumbai' else .03) and h > 9 and kind in (0, 1, 3): kind = 11  # stands on pillars: you can drive in and hide
        shapes.append([i, len(outB[i]), round(h, 1), {k: v for k, v in t.items() if k != 'name'}, np.round(c, 2).ravel().tolist()]); outB[i].append([round(h * 10), kind, shop, mask, int(rnd(0, 997))] + [int(round(v * 10)) for v in q.ravel()]); nS += 1
    # ---------- the ground, cut into the game's pieces
    CELLS = {}; parks = nature.intersection(R).difference(wide).difference(H); parks = parks.buffer(0); paved = unary_union([wide.buffer(1.4), F, H]); walkS = R.intersection(paved).difference(road).difference(parks); back = R.difference(paved).difference(road).difference(parks); sandU = unary_union(sand + wet).buffer(0) if sand + wet else Polygon(); pitU = unary_union(pitch).buffer(0) if pitch else Polygon()
    def ring(r, s0): q, er = f.back(np.array(r.coords)[:-1]); return None if er.max() > .6 or np.abs(q[:, 0] - s0 - L / 2).max() > 120 else [int(round(v * 10)) for v in q.ravel()]
    def put(g, s0, tol=.18, least=1.2):
        o = []
        for p in polys(g):
            p = p.simplify(tol)
            for p in polys(p):
                if p.area < least: continue
                e = ring(p.exterior, s0)
                if e is None or len(e) < 6: continue
                hs = [q for q in (ring(h, s0) for h in p.interiors if Polygon(h).area > .8) if q]; o.append([e] + hs)
        return o
    out = {}
    for i, q in real.items():
        s0 = i * L; st = 20 if place in ('mumbai', 'london', 'dubai') else 15; P = dict(b=outB[i], w=[], y=[], g=[], r=[], n=[]); zone1 = cells[i].buffer(1); walk1, back1, road1, park1 = [g.intersection(zone1) for g in (walkS, back, road, parks)]
        for s in range(s0, s0 + L, st):
            xs = [q['x0'], q['x1']] if place in ('london', 'dubai') else [x for x in np.arange(q['x0'], q['x1'], 40 if place == 'mumbai' else 12)] + [q['x1']]
            for c in [cell(s, s + st, a, b, 3) for a, b in zip(xs, xs[1:])]:
             P['w'] += put(walk1.intersection(c), s0); P['y'] += put(back1.intersection(c), s0); P['r'] += put(road1.intersection(c), s0); pk = park1.intersection(c); P['g'] += put(pk.difference(sandU), s0); P['n'] += put(pk.intersection(sandU), s0)
        # the kerb: the edge of the roadway, as lines
        k = []; bd = road1.boundary.intersection(cells[i]).intersection(R.buffer(-.4)).difference(H.buffer(.3))
        m = linemerge(lines(bd)) if lines(bd) else None
        for g in lines(m):
            g = g.simplify(.15)
            if g.length < .8: continue
            z, er = f.back(np.array(g.coords)); 
            if er.max() < .6: k.append([int(round(v * 10)) for v in z.ravel()])
        P['k'] = k; out[i] = P
    # openings in the edge of the main road
    mouths = []
    for i, q in real.items():
        if not q['join']: continue
        s = np.arange(i * L, i * L + L, .5); p = at(s, np.full(len(s), edge + .6)); on = [road.contains(Point(a)) for a in p]; k = 0
        while k < len(on):
            if on[k]:
                j = k
                while j < len(on) and on[j]: j += 1
                mouths.append([s[k], s[min(j, len(s) - 1)]]); k = j
            k += 1
    mouths.sort(); M2 = []
    for a, b in mouths: M2[-1:] = [[M2[-1][0], b]] if M2 and a - M2[-1][1] < 1.2 else M2[-1:] + [[a, b]]
    mouths = [[round((a + b) * 5), round((b - a) * 5)] for a, b in M2 if b - a > 3]
    # streets that leave the city: closed there
    stops = []; bound = R.boundary
    for g, e in zip(ln, G):
        for v, c in ((e[0], g.coords[0]), (e[1], g.coords[-1])):
            sx = f.back([c])[0][0]; q = real.get(int(sx[0] // L)); p = Point(c)
            if bound.distance(p) < 2 and not (q and q['join'] and sx[1] < edge + 3) and not any(math.dist(c, l[3]) < 3 for l in links): d = g.interpolate(4 if v == e[0] and c == g.coords[0] else g.length - 4); sd = f.back([(d.x, d.y)])[0][0]; stops.append([round(sd[0] * 10), round(sd[1] * 10), round(math.degrees(math.atan2(c[1] - d.y, c[0] - d.x))), round((hw(e[2]) + 1) * 10)])
    # ---------- junctions, crossings, lights, trees, names
    inc = collections.defaultdict(list); [(inc[e[0]].append(k), inc[e[1]].append(k)) for k, e in enumerate(G)]; sig = set()
    for p in signals:
        j = min(range(len(jn)), key=lambda j: jn[j].distance(p))
        if jn[j].distance(p) < 24 and sum(ROAD[G[k][2]][0] >= 1 for k in inc[used[j]]) >= 3: sig.add(j)
    if len(sig) < len(used) * .05:  # few lights on the map: put them where big streets cross
        for j, v in enumerate(used):
            c = sorted((ROAD[G[k][2]][0] for k in inc[v]), reverse=True)
            if len(c) >= 3 and c[0] >= 4 and c[2] >= 2: sig.add(j)
    zeb = []
    for p in cross:
        z = [k for k in ST.query(p.buffer(6)) if ln[k].distance(p) < 5 and ROAD[G[k][2]][0] >= 1]
        if z: k = min(z, key=lambda k: ln[k].distance(p)); d = ln[k].project(p); (zeb.append([int(k), round(d * 10)]) if 5 < d < ln[k].length - 5 and not any(a == k and abs(b - d * 10) < 80 for a, b in zeb) else 0)
    for j in sig:
        v = used[j]
        for k in inc[v]:
            if ROAD[G[k][2]][0] < 1 or ln[k].length < 24: continue
            w = max((hw(G[o][2]) for o in inc[v] if o != k), default=4) + 3.2; d = w if G[k][0] == v else ln[k].length - w
            if not any(a == k and abs(b - d * 10) < 110 for a, b in zeb): zeb.append([k, round(d * 10)])
    tr = []; bt = prep(solidB.buffer(1.2)); rb = prep(road.buffer(.55)); inR = prep(R.buffer(-.5))
    for p in trees:
        if inR.contains(p) and not rb.contains(p) and not bt.contains(p) and not H.intersects(p): tr.append(p)
    have = STRtree(tr) if tr else None
    for g in polys(parks.difference(pitU).difference(sandU)):
        if g.area < 40: continue
        n = min(60, int(g.area / (150 if place != 'alps' else 120))); a, b, c, d = g.bounds; pg = prep(g.buffer(-.8))
        for _ in range(n): p = Point(rnd(a, c), rnd(b, d)); (tr.append(p) if pg.contains(p) and not bt.contains(p) and (have is None or have.query(p.buffer(6)).size == 0) else 0)
    dens = dict(monaco=120, alps=300, mumbai=380, london=420, dubai=170)[place]  # gardens and courtyards
    for g in polys(back.difference(solidB.buffer(2.2)).buffer(-1.2)):
        if g.area < 30: continue
        a, b, c, d = g.bounds; pg = prep(g); n = min(90, g.area / dens); n = int(n) + (rnd() < n % 1); k = 0
        for _ in range(n * 12):
            p = Point(rnd(a, c), rnd(b, d))
            if k < n and pg.contains(p) and not any(q.distance(p) < 4 for q in tr[-40:]): tr.append(p); k += 1
    if len(trees) < 400 or place == 'mumbai':
        for g, e in zip(ln, G):
            if ROAD[e[2]][0] < 2 or rnd() < .35: continue
            d = 9
            while d < g.length - 9:
                for side in (1, -1):
                    if rnd() < .5: continue
                    a, b = g.interpolate(d - .5), g.interpolate(d + .5); o = (hw(e[2]) + .8) * side; p = Point(a.x + (b.x - a.x) / 2 - (b.y - a.y) * o, a.y + (b.y - a.y) / 2 + (b.x - a.x) * o)
                    if inR.contains(p) and not rb.contains(p) and not bt.contains(p) and not H.buffer(2).contains(p): tr.append(p)
                d += 13
    tq = f.back([(p.x, p.y) for p in tr])[0] if tr else []; T2 = [[round(a * 10), round(b * 10)] for a, b in tq if int(a // L) in real]
    places.sort(key=lambda p: -p[3] - (4000 if p[0] in ('station', 'hospital', 'museum', 'church') else 0)); PL = []; seen = set()
    for k, n, p, a in places:
        sx = f.back([(p.x, p.y)])[0][0]; i = int(sx[0] // L)
        if n in seen or i not in real or not real[i]['x0'] < sx[1] < real[i]['x1'] or any(math.dist(sx, q[2:4]) < 70 for q in PL): continue
        seen.add(n); PL.append([k, n, round(sx[0], 1), round(sx[1], 1)])
    # ---------- write
    def nm(n):
        if n not in nid: nid[n] = len(names); names.append(n)
        return nid[n]
    def way(g): q, er = f.back(np.array(g.simplify(.3).segmentize(18).coords)); return [int(round(v * 10)) for v in q.ravel()]
    nodes = []
    for j, v in enumerate(used): q = f.back([cen[v]])[0][0]; nodes.append([round(q[0] * 10), round(q[1] * 10), 1 if j in sig else 0])
    edges = [[num[e[0]], num[e[1]], ROAD[e[2]][0], nm(e[3]), e[4]] + way(g) for g, e in zip(ln, G)]
    lk = []; 
    for b, k, d, p in links: j = min(range(len(jn)), key=lambda j: math.dist(cen[used[j]], p)); (lk.append([b, k, d, j]) if math.dist(cen[used[j]], p) < 4 else 0)
    pq = f.back([(p[0], p[1]) for p in cars])[0] if cars else []; fr = lambda s, x, a: (lambda t: round(math.degrees((a - t + math.pi) % (2 * math.pi) - math.pi)))(math.atan2(*(lambda u: (u[1], u[0]))((at(s + 1, x) - at(s - 1, x))[0])))
    PC = [[round(q[0] * 10), round(q[1] * 10), fr(q[0], q[1], c[2]), c[3], int(rnd(0, 997)), c[4]] for q, c in zip(pq, cars) if int(q[0] // L) in real]
    PT = [[round(p[0] * 10), round(p[1] * 10), fr(p[0], p[1], p[2]), p[3], p[4]] for p in plots]
    J = dict(edge=edge, chunks={str(i): P for i, P in out.items()}, nodes=nodes, edges=edges, names=names, mouths=mouths, stops=stops, zebra=[[int(a), int(b)] for a, b in zeb], trees=T2, places=PL, cars=PC, plots=PT, links=lk, x={str(i): [round(q['x0'], 2), q['x1']] for i, q in real.items()}); fn = os.path.join(DATA, f'city_{place}.json'); s = json.dumps(J, separators=(',', ':'), ensure_ascii=False, default=lambda o: o.item()); open(fn, 'w', encoding='utf8').write(s)
    if os.environ.get('SHAPES'): json.dump(shapes, open(os.environ['SHAPES'], 'w'), separators=(',', ':'))
    print(f'{fn[-20:]} {len(s) / 1e6:.2f} MB, packed {len(gzip.compress(s.encode())) / 1e6:.2f} MB; houses {nS}, lights {len(sig)}, crossings {len(zeb)}, trees {len(T2)}, places {len(PL)}, openings {len(mouths)}, closed ends {len(stops)}, links {len(lk)}')
if __name__ == '__main__':
    for p in sys.argv[1:] or CFG: build(p)
