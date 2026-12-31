# The buildings of Dubai in 3D, made in Blender with the Blosm add-on (github.com/vvoovv/blosm, GPL-3.0) from the OpenStreetMap data.
# Blosm turns outlines, building parts, heights and roof shapes into meshes. This script then gives every wall a picture (see STYLE.dubai in
# public/js/city.js), puts parapets, plant rooms, tanks and spires on the roofs, lays streets and the airfield on the ground, sorts everything
# into the game's stretches of 120 m and saves one .glb: h<i> houses, d<i> details, g<i> ground, water.
# Run inside Blender or with pip's bpy: BLOSM=<folder that holds blosm/> python3 tools/cities/blosm_city.py <shapes.json> [save.blend]
#   shapes.json comes from build_city.py (SHAPES=shapes.json python3 build_city.py dubai): the houses beside the road, cut clear of the streets.
import sys, os, json, gzip, math, re, tempfile
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.environ['BLOSM'])
import bpy, addon_utils
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union, polygonize
from shapely.strtree import STRtree
from shapely.prepared import prep
import shapely
from scipy.spatial import cKDTree
from frame import Frame, DATA
L = 120; f = Frame('dubai'); T = cKDTree(f.P); SP = json.load(open(sys.argv[1])); PLAN = json.load(open(os.path.join(HERE, 'plan_dubai.json'))); MAP = lambda n: json.load(gzip.open(os.path.join(HERE, 'map', n)))
LAY = ['f0', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'plain', 'roof', 'stone', 'sand', 'metal', 'grass', 'pave', 'soil']; NL = {n: i for i, n in enumerate(LAY)}
dec = lambda l: np.array(l, float).reshape(-1, 2).cumsum(0) / 1e6; num = lambda v: float(re.sub(r'[^0-9.]', '', str(v).split(';')[0]) or 0); at = lambda s, x: f.at(np.atleast_1d(s), np.atleast_1d(x))
def side(W):  # nearest place on the road and on which side of it: s, metres to the right
    d, i = T.query(W); i = np.atleast_1d(i); d = np.atleast_1d(d); W = np.atleast_2d(W); h = f.H[i]; r = (W - f.P[i]) @ np.array([1, 0]) * -np.cos(h) + (W - f.P[i]) @ np.array([0, 1]) * np.sin(h); return i * f.d, np.sign(r) * d
def cell(i, x0, x1): s = np.linspace(i * L, i * L + L, 9); x = np.linspace(x0, x1, 8); return Polygon(np.vstack([at(s, np.full(9, x0)), at(np.full(8, s[-1]), x)[1:], at(s[::-1], np.full(9, x1))[1:], at(np.full(8, s[0]), x[::-1])[1:-1]])).buffer(0)
CITY = {c[0]: c for c in PLAN['C'] if c}; RIGHT = unary_union([cell(i, c[4], c[5]) for i, c in CITY.items()]); inR = prep(RIGHT.buffer(1)); line = lambda a, b: LineString(f.P[int(a / f.d):int(b / f.d) + 2])
ROADWAY = unary_union([line(0, 4400).buffer(31), line(4400, 16150).buffer(20), line(16150, f.len).buffer(16)]); HOLD = unary_union([cell2 for h in PLAN['hold'] for cell2 in [Polygon(np.vstack([at(h[0], h[2]), at(h[1], h[2]), at(h[1], h[3]), at(h[0], h[3])]))]])
# ---------- the houses for Blosm: those beside the road as the game has them, the others straight from the map
rec = {}; N = []; W = []; nid = 0; way = 0; lo2 = lambda P: np.c_[f.lo - P[:, 0] / f.kx, f.la + P[:, 1] / f.ky]
def add(P, tags, info=None):
    global nid, way
    P = P[:-1] if np.allclose(P[0], P[-1]) else P; ids = []
    if len(P) < 3: return
    for lon, lat in lo2(P): nid += 1; N.append(f'<node id="{nid}" lat="{lat:.8f}" lon="{lon:.8f}" version="1"/>'); ids.append(nid)
    way += 1; W.append(f'<way id="{way}" version="1">' + ''.join(f'<nd ref="{i}"/>' for i in ids + ids[:1]) + ''.join(f'<tag k="{k}" v="{str(v).replace("&", "+").replace(chr(34), "")}"/>' for k, v in tags.items()) + '</way>')
    if info: rec[str(way)] = info
KEEP = ('building', 'roof', 'height', 'min_height'); shapes = []
for i, n, h, t, c in SP:
    P = np.array(c).reshape(-1, 2); shapes.append(Polygon(P).buffer(0)); add(P, {**{k: v for k, v in t.items() if k.startswith(KEEP) and k != 'building:levels'}, 'height': h, 'building': t.get('building', 'yes')}, dict(i=i, n=n, h=h, t=t, a=Polygon(P).area))
parts = []; k = 0; far = []
for e in MAP('dubai_build.json.gz'):
    t = e[1]
    for l in [e[2]] if e[0] == 'w' else e[2]:
        P = f.world(*dec(l).T)
        if len(P) < 4: continue
        g = Polygon(P).buffer(0)
        if g.is_empty or g.area < 30: continue
        c = np.array(g.representative_point().coords); s, x = side(c); s = float(s[0]); x = float(x[0]); h = num(t.get('height', 0)) or num(t.get('building:levels', 0)) * 3.4
        if inR.contains(Point(c[0])) or g.intersects(ROADWAY) or HOLD.intersects(g) or g.intersection(RIGHT).area > g.area * .1: continue
        if abs(x) > 420 and h < 16 or abs(x) > 800 and h < 45: continue
        far.append((g, s, x, h, t, P))
print('beside the road', len(SP), 'further away', len(far))
for g, s, x, h, t, P in far: add(P, {**{q: v for q, v in t.items() if q.startswith(KEEP)}, 'height': round(h, 1), 'building': t.get('building', 'yes')}, dict(i=int(min(s, f.len - 1) // L), n=10000 + k, h=h, t=t, a=g.area, x=x)); k += 1
HT = STRtree(shapes + [q[0] for q in far]); every = shapes + [q[0] for q in far]
import xml.etree.ElementTree as ET
root = ET.parse(gzip.open(os.path.join(HERE, 'map', 'dubai.osm.gz'))).getroot(); nd = {n.get('id'): (float(n.get('lon')), float(n.get('lat'))) for n in root.iter('node')}; np0 = 0
for w in root.iter('way'):
    t = {q.get('k'): q.get('v') for q in w.iter('tag')}
    if 'building:part' not in t: continue
    P = f.world(*np.array([nd[q.get('ref')] for q in w.iter('nd')]).T); g = Polygon(P).buffer(0)
    if g.is_empty: continue
    c = g.representative_point()
    if any(every[j].contains(c) for j in HT.query(c)): add(P, t); np0 += 1
print('building parts', np0); D = tempfile.mkdtemp(); OSM = os.path.join(D, 'dubai_blosm.osm'); open(OSM, 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<osm version="0.6" generator="blosm_city.py">\n' + '\n'.join(N + W) + '\n</osm>')
# ---------- Blosm
bpy.ops.wm.read_factory_settings(use_empty=True); addon_utils.enable('blosm', default_set=True); bpy.context.preferences.addons['blosm'].preferences.dataDir = D
S = bpy.context.scene.blosm; S.progressiveImport = False; S.dataType = 'osm'; S.osmSource = 'file'; S.osmFilepath = OSM; S.mode = '3Dsimple'; S.singleObject = False; S.loadMissingMembers = False
for q in ('buildings', 'water', 'forests', 'vegetation', 'highways', 'railways'): setattr(S, q, q == 'buildings')
print(bpy.ops.blosm.import_data()); from blosm.util.transverse_mercator import TransverseMercator
tm = TransverseMercator(lat=bpy.context.scene['lat'], lon=bpy.context.scene['lon'])
def world(co):  # Blosm's metres -> the game's
    g = np.array([tm.toGeographic(x, y) for x, y in co[:, :2]]); return np.c_[f.world(g[:, 1], g[:, 0]), co[:, 2]]
# ---------- sorting the faces
class Bag:
    def __init__(b): b.p = []; b.n = []; b.u = []; b.c = []; b.l = []; b.h = []; b.t = []
    def poly(b, P, uv, lay, col, house, tris=None):
        i = len(b.p); P = np.asarray(P, float); a = np.zeros(3)
        for q, r in zip(P, np.roll(P, -1, 0)): a += np.cross(q, r)
        l = np.linalg.norm(a) or 1; nn = a / l
        for q, u in zip(P, uv): b.p.append(tuple(q)); b.n.append(tuple(nn)); b.u.append(tuple(u)); b.c.append(col); b.l.append(NL[lay]); b.h.append(house)
        b.t += [(i + x, i + y, i + z) for x, y, z in (tris if tris is not None else [(0, j, j + 1) for j in range(1, len(P) - 1)])]
bags = {}; bag = lambda k, i: bags.setdefault(f'{k}{i}', Bag()); rnd = lambda k: (k * 2654435761 % 2 ** 32) / 2 ** 32
CREAM = [(.93, .89, .80), (.90, .83, .71), (.95, .93, .88), (.86, .78, .66), (.96, .95, .93), (.84, .80, .74)]; GLASS = [(1, 1, 1), (.90, .96, 1), (.86, .92, .95), (1, .96, .88), (.94, 1, .98)]
NAMED = {'white': (.95, .95, .93), 'grey': (.6, .6, .6), 'gray': (.6, .6, .6), 'black': (.16, .17, .18), 'silver': (.8, .82, .84), 'beige': (.9, .84, .72), 'brown': (.5, .38, .28), 'blue': (.45, .6, .78), 'gold': (.85, .7, .4)}
def colour(t, k):
    v = str(t.get(k) or '').lower()
    if re.fullmatch(r'#[0-9a-f]{6}', v): return tuple((int(v[i:i + 2], 16) / 255) ** .9 for i in (1, 3, 5))
    return NAMED.get(v)
def look(r):  # which picture and colour the walls get
    t, h, a, u = r['t'], r['h'], r['a'], rnd(r['i'] * 977 + r['n'] * 13 + 5); b = t.get('building', 'yes'); m = t.get('building:material', '')
    if b in ('mosque', 'temple', 'church') or t.get('amenity') == 'place_of_worship': return 'sand', (.96, .92, .84)
    if b in ('hangar', 'warehouse', 'industrial', 'transportation') or t.get('aeroway') in ('hangar', 'terminal'): return ('f2', (.95, .98, 1)) if t.get('aeroway') == 'terminal' or b == 'transportation' else ('metal', (.92, .92, .90))
    if h > 500: return 'f7', (.96, .98, 1)
    if h > 90: l = ['f6', 'f7', 'f3', 'f6', 'f2', 'f3', 'f6', 'f7'][int(u * 8)]
    elif h > 34: l = ['f0', 'f2', 'f3', 'f1', 'f3', 'f0', 'f6', 'f1'][int(u * 8)]
    elif h > 12.5: l = ['f0', 'f1', 'f2', 'f0', 'f1', 'f3'][int(u * 6)]
    else: l = ['f5', 'f1', 'f5', 'f0'][int(u * 4)] if a < 900 else ['f1', 'f2', 'f5'][int(u * 3)]
    if m == 'glass' and l not in ('f2', 'f3', 'f6', 'f7'): l = 'f6' if h > 60 else 'f2'
    v = rnd(r['n'] * 31 + r['i'] * 7 + 1); c = colour(t, 'building:colour') or (CREAM[int(v * 6)] if l in ('f0', 'f1', 'f5', 'f4') else GLASS[int(v * 5)]); return l, c
def inset(P, d):  # the same corners, moved inwards (P runs against the clock seen from above)
    n = len(P); o = []
    for i in range(n):
        a, b, c = P[i - 1], P[i], P[(i + 1) % n]; u = b - a; v = c - b; lu = np.hypot(*u); lv = np.hypot(*v)
        if lu < 1e-6 or lv < 1e-6: o.append(b); continue
        n1 = np.array([-u[1], u[0]]) / lu; n2 = np.array([-v[1], v[0]]) / lv; m = n1 + n2; k = 1 + n1 @ n2; o.append(b + m * d / max(k, .35))
    return np.array(o)
def boxy(b, m, d, hu, hw, z0, z1, lay, col, house):  # a box: middle, direction, half sizes
    e = np.array([-d[1], d[0]]); c = [m + d * u * hu + e * w * hw for u, w in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(4): p, q = c[i], c[(i + 1) % 4]; l = math.dist(p, q); b.poly([[*p, z0], [*q, z0], [*q, z1], [*p, z1]], [(0, 0), (l / 3, 0), (l / 3, (z1 - z0) / 3), (0, (z1 - z0) / 3)], lay, col, house)
    b.poly([[*p, z1] for p in c], [(0, 0), (.4, 0), (.4, .4), (0, .4)], lay, col, house)
def pipe(b, m, r0, r1, z0, z1, n, lay, col, house, cap=1):
    a = np.linspace(0, 2 * math.pi, n + 1); q = np.c_[np.cos(a), np.sin(a)]
    for i in range(n): p0, p1 = q[i], q[i + 1]; F = [[*(m + p0 * r0), z0], [*(m + p1 * r0), z0], [*(m + p1 * r1), z1], [*(m + p0 * r1), z1]]; b.poly(F if r1 > .01 else F[:3], [(i / n, 0), ((i + 1) / n, 0), ((i + 1) / n, .3), (i / n, .3)][:4 if r1 > .01 else 3], lay, col, house)
    if cap and r1 > .01: b.poly([[*(m + p * r1), z1] for p in q[:-1]], [(.1, .1)] * n, lay, col, house)
def tess(Q):
    from mathutils import Vector
    from mathutils.geometry import tessellate_polygon
    o = []
    for a, b, c in tessellate_polygon([[Vector((*q, 0)) for q in Q]]): u, v = Q[b] - Q[a], Q[c] - Q[a]; o.append((a, b, c) if u[0] * v[1] - u[1] * v[0] > 0 else (a, c, b))
    return o
tops = []; count = 0
for o in list(bpy.context.scene.objects):
    if o.type != 'MESH' or str(o.get('id')) not in rec: continue
    r = rec[str(o.get('id'))]; me = o.data; co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    if not len(co): continue
    M = np.array(o.matrix_world); co = co @ M[:3, :3].T + M[:3, 3]; V = world(co); lay, col = look(r); B = bag('h', r['i']); count += 1; top = V[:, 2].max(); mosque = lay == 'sand'; roofc = colour(r['t'], 'roof:colour') or ((.93, .90, .84) if rnd(r['n'] + 3) < .5 else (.80, .76, .70)); done = 0
    for p in me.polygons:
        vi = list(p.vertices)[::-1]; P = V[vi]; nz = p.normal.z; P2 = P.copy()  # the game's x runs to the west: seen that way round the corners go backwards
        if abs(nz) < .35:
            e = np.roll(P, -1, 0) - P; j = int(np.argmax(np.hypot(e[:, 0], e[:, 1]))); d = e[j, :2] / (np.hypot(*e[j, :2]) or 1); u = (P[:, :2] - P[0, :2]) @ d; w = np.ptp(u); z0 = 0 if P[:, 2].min() < .3 else P[:, 2].min()
            if P[:, 2].min() < .3: P2[P[:, 2] < .3, 2] = -.5
            cols = max(1, round(w / 3.4)) / 4 if w > 2.1 else .03; s0 = (r['n'] * 3 + p.index) % 4 / 4 if w > 2.1 else 0; uv = np.c_[s0 + (u - u.min()) / (w or 1) * cols, (P2[:, 2] - z0) / 13.2]; B.poly(P2, uv, lay, col, r['n'])
        elif nz > 0:
            flat = nz > .98; q = P[:, :2]; tr = None; per = 'sand' if mosque and not flat else 'roof' if flat else 'plain'
            if len(P) > 4 or len(P) == 4 and not flat: me.calc_loop_triangles() if not done else None; done = 1; tr = [tuple(vi.index(a) for a in t.vertices)[::-1] for t in me.loop_triangles if t.polygon_index == p.index]
            B.poly(P, q / 7 if flat else q / 5, per, roofc if flat else (.95, .92, .86) if mosque else (.72, .58, .46) if r['h'] < 14 else (.62, .66, .70), r['n'], tr)
            if not flat or len(P) > 60 or r['n'] >= 10000 and abs(r['x']) > (240 if top < 75 else 700): continue
            g = Polygon(q)
            if not g.is_valid or g.area < 40: continue
            E = bag('d', r['i']); z = P[0, 2]; Q = q if g.exterior.is_ccw else q[::-1]; I = inset(Q, .32); up = 1.0 if top > 20 else .7
            if Polygon(I).is_valid and z > 4:  # a parapet round the roof
                wc = col if lay in ('f0', 'f1', 'f5', 'sand') else (.70, .73, .76)
                for i in range(len(Q)):
                    a, b, c, d2 = Q[i], Q[(i + 1) % len(Q)], I[(i + 1) % len(Q)], I[i]
                    if math.dist(a, b) < .3: continue
                    E.poly([[*a, z], [*b, z], [*b, z + up], [*a, z + up]], [(0, 0), (.1, 0), (.1, .05), (0, .05)], 'plain', wc, r['n']); E.poly([[*a, z + up], [*b, z + up], [*c, z + up], [*d2, z + up]], [(0, 0), (.1, 0), (.1, .05), (0, .05)], 'plain', wc, r['n']); E.poly([[*c, z], [*d2, z], [*d2, z + up], [*c, z + up]], [(0, 0), (.1, 0), (.1, .05), (0, .05)], 'plain', tuple(v * .8 for v in wc), r['n'])
            m = np.array(g.representative_point().coords[0]); e = np.roll(Q, -1, 0) - Q; j = int(np.argmax(np.hypot(*e.T))); d = e[j] / np.hypot(*e[j]); room = prep(g.buffer(-2.4)); R = np.random.RandomState(r['n'] * 7 + p.index); bx = g.bounds
            if room.contains(Point(m)) and g.area > 90: boxy(E, m, d, min(3.2, math.sqrt(g.area) * .16), min(2.2, math.sqrt(g.area) * .12), z, z + (5.4 if top > 90 else 2.9), 'plain', (.82, .79, .73), r['n'])
            put = 0
            for _ in range(26):
                c = np.array([R.uniform(bx[0], bx[2]), R.uniform(bx[1], bx[3])])
                if put >= (7 if g.area > 500 else 3) or not room.contains(Point(c)) or np.hypot(*(c - m)) < 5: continue
                put += 1
                if top < 24 and R.rand() < .5: pipe(E, c, .95, .95, z + .5, z + 2.3, 8, 'plain', (.94, .94, .92), r['n'])  # water tanks
                else: boxy(E, c, d, 1.2, .8, z, z + 1.3, 'plain', (.74, .76, .77), r['n'])
            if z > top - 1 and top > 130 and not r['t'].get('roof:shape'):  # what the top of a tower carries
                u = rnd(r['n'] * 5 + r['i'])
                if u < .30 and g.area > 420: pipe(E, m, 9, 9, z + 5.6, z + 6.1, 20, 'plain', (.32, .34, .36), r['n']); pipe(E, m, .8, 8, z + 3, z + 5.6, 10, 'plain', (.5, .52, .54), r['n'], 0)
                elif u < .62: pipe(E, m, .7, .12, z + 5, z + 5 + 14 + 26 * rnd(r['n']), 6, 'plain', (.86, .88, .90), r['n'])
                else:
                    I2 = inset(Q, 2.6)
                    if Polygon(I2).is_valid and Polygon(I2).area > 60:
                        for i in range(len(I2)): a, b = I2[i], I2[(i + 1) % len(I2)]; E.poly([[*a, z], [*b, z], [*b, z + 6.5], [*a, z + 6.5]], [(0, 0), (.5, 0), (.5, .5), (0, .5)], lay, col, r['n'])
                        E.poly([[*q, z + 6.5] for q in I2], I2 / 7, 'roof', roofc, r['n'], tess(I2))
    if top > 75: tops.append([round(float(v), 1) for v in (*V[np.argmax(V[:, 2])][:2], top + 3)])
print('houses made', count, 'towers with a light', len(tops))
# ---------- the ground: streets on the side one only looks at, parks, the airfield, water
A = []; WALL = lambda P: Polygon(P).buffer(0); road = {'motorway': 9, 'trunk': 8.5, 'primary': 7, 'secondary': 6, 'tertiary': 4.8, 'residential': 4, 'unclassified': 4, 'living_street': 3.4, 'service': 2.6}; near = unary_union([line(4400, f.len).buffer(900)]); np1 = prep(near); ways = []; green = []; sand = []; wet = []
for e in MAP('dubai_roads.json.gz'):
    h = e[1].get('highway', '').replace('_link', '')
    if e[0] != 'w' or h not in road or e[1].get('tunnel') == 'yes' or len(e[2]) < 4: continue
    ways.append(LineString(f.world(*dec(e[2]).T)).buffer(road[h], quad_segs=2, cap_style='flat'))
for e in MAP('dubai_land.json.gz'):
    if e[0] == 'n': continue
    t = e[1]
    for l in [e[2]] if e[0] == 'w' else e[2]:
        if len(l) < 8: continue
        g = Polygon(f.world(*dec(l).T)).buffer(0)
        for q in e[3] if e[0] == 'r' and len(e) > 3 else []:
            if len(q) >= 8: g = g.difference(Polygon(f.world(*dec(q).T)).buffer(0))
        (wet if t.get('natural') == 'water' else green if t.get('leisure') in ('park', 'garden', 'pitch', 'golf_course') or t.get('landuse') in ('grass', 'recreation_ground', 'flowerbed') else sand).append(g)
rg = lambda r: np.array(r).reshape(-1, 2); W2 = unary_union([Polygon(rg(p[0]), [rg(h) for h in p[1:]]).buffer(0) for p in MAP('dubai_water.json.gz')]); cut = ROADWAY.union(RIGHT.buffer(.4)).union(HOLD); R2 = unary_union(ways).difference(cut); G2 = unary_union(green).difference(cut).difference(R2).difference(W2)
air = MAP('dubai_air.json.gz'); ln = lambda a: LineString(np.array(a[2]).reshape(-1, 2)); AP = []; TX = []; TC = []; RW = []; ST = []; METRO = []
for a in air:
    P = np.array(a[2]).reshape(-1, 2)
    if len(P) < 2: continue
    if a[0] == 'apron' and len(P) > 3: AP.append(Polygon(P).buffer(5)); ST.append(LineString(P))
    elif a[0] == 'taxiway': TX.append(LineString(P).buffer(12.5, cap_style='flat', quad_segs=3)); TC.append(LineString(P))
    elif a[0] == 'runway': RW.append(LineString(P))
    elif a[0] == 'metro': METRO.append(P)
OWN = line(0, 4350); other = [r for r in RW if r.centroid.distance(OWN) > 120]; TAR = unary_union(TX + [r.buffer(37) for r in other]); CON = unary_union(AP).difference(TAR).difference(ROADWAY)
def lay_down(g, y, layer, col, size, key='g'):  # flat shapes, cut into squares so that each piece belongs to one stretch
    n = 0
    for x0 in range(-2600, 8800, 200):
        for y0 in range(-9600, 3800, 200):
            c = box(x0, y0, x0 + 200, y0 + 200)
            if not g[1].intersects(c): continue
            q = g[0].intersection(c).simplify(.25)
            for p in shapely.get_parts(q):
                if p.geom_type != 'Polygon' or p.area < 4: continue
                m = np.array(p.representative_point().coords); s, x = side(m); B = bag(key, int(min(s[0], f.len - 1) // L)) if key in 'gr' else bag(key, '')
                for t in shapely.get_parts(shapely.constrained_delaunay_triangles(p)): P = np.array(t.exterior.coords)[:3]; P = P if t.exterior.is_ccw else P[::-1]; B.poly(np.c_[P, np.full(3, y)], P / size, layer, col, 0); n += 1
    print(layer, col, n, 'triangles')
pg = lambda g: (g, prep(g))
lay_down(pg(R2.intersection(near)), .035, 'plain', (.115, .115, .12), 12); lay_down(pg(unary_union(ways).difference(ROADWAY).intersection(RIGHT)), .03, 'plain', (.115, .115, .12), 12, 'r'); lay_down(pg(G2.intersection(near)), .02, 'grass', (1, 1, 1), 6); lay_down(pg(CON), .02, 'pave', (.98, .90, .78), 8); lay_down(pg(TAR.difference(ROADWAY)), .035, 'plain', (.13, .13, .135), 12)
stripe = lambda l, w: unary_union([q.buffer(w, cap_style='flat', quad_segs=1, join_style='mitre') for q in l]); lay_down(pg(stripe(TC, .22).difference(ROADWAY)), .05, 'plain', (.86, .62, .06), 9); lay_down(pg(stripe(ST, .12).difference(TAR).difference(ROADWAY)), .045, 'plain', (.80, .80, .78), 9)
def runway(P0, P1, y):  # white paint: ends, numbers left out, middle line, touchdown blocks, edges
    d = np.array(P1) - P0; l = np.hypot(*d); d = d / l; e = np.array([-d[1], d[0]]); q = lambda u0, u1, w0, w1: Polygon([P0 + d * u + e * w for u, w in ((u0, w0), (u1, w0), (u1, w1), (u0, w1))]); o = [q(60, l - 60, w - .45, w + .45) for w in (-28.5, 28.5)] + [q(u, u + 30, -.45, .45) for u in np.arange(120, l - 150, 50)]
    for a, s in ((0, 1), (l, -1)):
        t = lambda u: a + s * u
        for w in np.arange(-26, 27, 4): o += [q(*sorted((t(66), t(96))), w - .9, w + .9)] if abs(w) > 1 else []
        for u, n in ((150, 3), (300, 0), (450, 2), (600, 1)):
            for z in (-1, 1): o += [q(*sorted((t(u), t(u + 22))), *sorted((z * (9 + 3.4 * j), z * (11 + 3.4 * j)))) for j in range(n)] if n else [q(*sorted((t(u), t(u + 45))), *sorted((z * 9, z * 17)))]
    return unary_union(o)
for r in ([other[0]] if other else []): u = unary_union(other); a, b = max(((np.array(p), np.array(q)) for s in other for p in s.coords for w in other for q in w.coords), key=lambda v: np.hypot(*(v[0] - v[1]))); lay_down(pg(runway(a, b, 0)), .055, 'plain', (.92, .92, .90), 9)
lay_down(pg(runway(f.P[0] + 0, f.P[int(4350 / f.d)] + 0, 0)), .03, 'plain', (.92, .92, .90), 9)
lay_down(pg(W2.difference(line(0, 7000).buffer(19)).difference(line(7950, f.len).buffer(19)).difference(RIGHT)), 0, 'plain', (1, 1, 1), 10, 'water')
# the metro on its viaduct: a deck on pillars beside the road
mv = []
for P in METRO:
    s, x = side(P)
    if np.median(np.abs(x)) > 330: continue
    l = LineString(P); o = np.array([l.interpolate(d).coords[0] for d in np.arange(0, l.length, 14)])
    if len(o) < 3: continue
    mv.append(np.round(o, 1).tolist())
    for j in range(len(o) - 1):
        m = (o[j] + o[j + 1]) / 2; s, x = side(m); i = int(min(s[0], f.len - 1) // L)
        if abs(x[0]) < 14 or inR.contains(Point(m)): continue
        d = o[j + 1] - o[j]; w = np.hypot(*d); d /= w; B = bag('h', i); boxy(B, m, d, w / 2 + .1, 4.6, 7.2, 8.6, 'plain', (.80, .77, .71), 20000); [boxy(B, m + np.array([-d[1], d[0]]) * z * 4.5, d, w / 2 + .1, .12, 8.6, 9.7, 'plain', (.86, .83, .77), 20000) for z in (-1, 1)]
        if j % 2 == 0: pipe(B, m, 1.0, 1.0, -.4, 7.2, 8, 'plain', (.74, .71, .66), 20000, 0)
# ---------- out: one mesh for each name, with its own zero point at the start of its stretch
bpy.ops.object.select_all(action='DESELECT'); [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; total = 0
for name, b in sorted(bags.items()):
    if not b.t: continue
    i = int(name[1:]) if name[1:].isdigit() else 0; O = np.array([*(f.at(np.array([i * L * 1.]), np.array([0.]))[0]), 0]) if name != 'water' else np.zeros(3); P = np.array(b.p) - O; T3 = np.array(b.t)
    P = np.c_[P[:, 0], -P[:, 1], P[:, 2]]; Nn = np.array(b.n); Nn = np.c_[Nn[:, 0], -Nn[:, 1], Nn[:, 2]]  # the game's z is Blender's -y
    me = bpy.data.meshes.new(name); me.from_pydata(P.tolist(), [], T3[:, ::-1].tolist()); uv = me.uv_layers.new(name='UVMap'); vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); uv.data.foreach_set('uv', np.array(b.u, 'f')[vi].ravel())
    c = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.c_[np.array(b.c, 'f'), np.ones(len(b.c), 'f')].ravel())
    for k, v in (('_LAYER', b.l), ('_HOUSE', b.h)): q = me.attributes.new(k, 'FLOAT', 'POINT'); q.data.foreach_set('value', np.array(v, 'f'))
    me.normals_split_custom_set_from_vertices(np.where(np.isfinite(Nn), Nn, 0).tolist()); o = bpy.data.objects.new(name, me); o.location = (O[0], -O[1], 0); bpy.context.scene.collection.objects.link(o); total += len(P)
print('meshes', len(bpy.data.objects), 'corners', total); OUT = os.path.join(HERE, 'map', 'dubai_city_raw.glb'); bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_attributes=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_normals=True, export_materials='NONE', export_yup=True, export_apply=False)
json.dump(dict(tops=tops, metro=mv, layers=LAY), open(os.path.join(DATA, 'dubai_extra.json'), 'w'), separators=(',', ':')); print(os.path.getsize(OUT) / 1e6, 'MB')
if len(sys.argv) > 2: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(sys.argv[2]), compress=True)
