# Builds the cruise ship Solenne from the plan the game walks on (public/js/missions/ship-plan.js).
# Run with Blender's Python: pip install bpy, then python tools/vehicles/build_ship.py   (node must be installed too)
# Axes match the game: x left, y up, z forward. Lengths are metres, y = 0 is the water line.
import sys, os, json, subprocess; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from kit import *
PLAN = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "import('%s').then(m=>console.log(JSON.stringify(m.PLAN)))" % os.path.join(HERE, '..', '..', 'public', 'js', 'missions', 'ship-plan.js')])); Y = PLAN['DECK']; R = PLAN['ROOM']
clear()
for a in (('white', '#e9ebea', .42, .05), ('navy', '#13233b', .3, .2), ('boot', '#5d1a17', .7), ('teak', '#8d6540', .62), ('deck', '#5b6a72', .8), ('carpet', '#5a1822', .95), ('tile', '#c9ccc7', .32), ('panel', '#ddd2bf', .6), ('wood', '#5c3822', .38), ('gold', '#b8923f', .28, .9), ('steel', '#a4abaf', .3, .9), ('dark', '#1a1e23', .5, .3), ('seat', '#7a2230', .85), ('orange', '#d4581c', .45), ('canvas', '#d7dbe0', .9), ('vaultsteel', '#9aa1a6', .26, .95)): mat(*a)
mat('glass', '#8fb0bd', .06, .1, alpha=.2); mat('lamp', '#ffffff', .3, 0, '#ffe3b6', 5); mat('win', '#2a2118', .25, 0, '#ffc27a', 2.4); mat('screen', '#0c1418', .3, 0, '#7fd0ff', 1.6); mat('pool', '#1b8c9c', .08, 0, '#2ec4d6', .9); mat('red', '#7a0f0a', .3, 0, '#ff2a16', 4); mat('green', '#0a5a2a', .3, 0, '#2cff7a', 3); mat('amber', '#5a3a1c', .4, 0, '#ffb060', .42); mat('ledg', '#0a3a1c', .3, 0, '#2cff7a', .8); mat('ledr', '#3a0a06', .3, 0, '#ff2a16', .8); mat('bottle', '#1f4a30', .12, .1); mat('brandy', '#7a3a10', .12, .1); mat('ink', '#13233b', .4, .1); mat('inkgold', '#b8923f', .35, .8)
for a in (('pillar', '#d9d5cc', .2), ('ceil', '#e4e0d6', .7), ('paper', '#e2d3b4', .75), ('wains', '#5a3520', .42), ('marble', '#d9d5cc', .16), ('armour', '#6f787f', .5, .35), ('leaf', '#2f5a34', .8), ('clay', '#8a4a30', .85), ('pipe', '#c8ccc8', .45, .2), ('fire', '#b3201a', .4), ('cloth', '#eeece4', .9), ('piano', '#0b0c0e', .12, .1), ('card', '#a8814f', .9)): mat(*a)
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, (v - a) / (b - a))))
top = lambda z: 5.2 + 4.2 * sm(27, 60, z)
def W(z, y):  # half width of the hull at a place and a height
    up = 8.5 if z < 16 else 8.5 * (1 - min(1, (z - 16) / 44) ** 2.3); lo = 8.35 if z < 4 else 8.35 * max(0, 1 - min(1, (z - 4) / 56) ** 1.7); t = max(0, min(1, y / top(z))); w = lo + (up - lo) * t ** 1.25; return w * (1 - .16 * min(1, max(0, -y) / 1.4) ** 2) - (.4 * sm(-44, -51, z) if z < -44 else 0)
stem = lambda y: 52.5 + 7.5 * max(0, min(1.12, (y + 1.4) / 10.8)) ** .85  # the bow leans forward
rake = lambda z, y: z if z < 30 else 30 + (z - 30) * (stem(y) - 30) / 30
ZS = [-51, -49, -46, -40, -32, -20, -8, 2, 8, 13, 17, 21, 25, 29, 33, 37, 41, 44, 47, 50, 52.5, 55, 57, 58.6, 60]
def skin(lo, hi, n, m):  # one band of colour on both sides of the hull
    for s in (1, -1):
        me = bpy.data.meshes.new('skin'); v = [B(s * max(.0, W(z, y)), y, rake(z, y)) for z in ZS for j in range(n + 1) for y in (lo(z) + (hi(z) - lo(z)) * j / n,)]; k = n + 1; f = [(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for i in range(len(ZS) - 1) for j in range(n)]; me.from_pydata(v, [], f if s > 0 else [q[::-1] for q in f]); add('skin', me, m, 60)
skin(lambda z: -1.4, lambda z: .3, 2, 'boot'); skin(lambda z: .3, lambda z: 2.5 + 1.5 * sm(20, 60, z), 3, 'navy'); skin(lambda z: 2.5 + 1.5 * sm(20, 60, z), lambda z: 2.68 + 1.5 * sm(20, 60, z), 1, 'gold'); skin(lambda z: 2.68 + 1.5 * sm(20, 60, z), top, 5, 'white'); skin(top, lambda z: top(z) + (.0 if z < 33 else 1.0), 1, 'white')
hx = lambda x, d=.06: (x - d, x + d)
def slab(x0, x1, z0, z1, y0, y1, m, holes=()):  # a floor with openings for the stairs
    xs = sorted({x0, x1, *[min(max(v, x0), x1) for h in holes for v in h[:2]]}); zs = sorted({z0, z1, *[min(max(v, z0), z1) for h in holes for v in h[2:]]})
    for a, b in zip(xs, xs[1:]):
        for c, d in zip(zs, zs[1:]):
            if b - a > .01 and d - c > .01 and not any(h[0] < (a + b) / 2 < h[1] and h[2] < (c + d) / 2 < h[3] for h in holes): box(a, b, y0, y1, c, d, m)
S1, S2, S3 = [(s[1], s[2], s[3], s[4]) for s in PLAN['STAIRS']]
# ---------- floors and ceilings
[(box(*sorted((s * 7.55, s * 8.12)), -1.4, 5.2, -51.06, -50.9, 'white'), box(*sorted((s * 7.55, s * 8.13)), -1.4, 2.5, -51.07, -50.9, 'navy')) for s in (1, -1)]
box(-6.95, 6.95, .55, 1.6, -58, -51, 'white', .05); box(-6.8, 6.8, 1.6, 1.62, -57.9, -51, 'teak'); box(-7, 7, -.8, .55, -57.6, -51, 'boot')
for x0, x1, z0, z1, m in ((-7, 7, -51, -35, 'tile'), (-1.3, 1.3, -35, -4, 'carpet'), (1.3, 7, -33, -25, 'tile'), (1.3, 7, -17.5, -4, 'tile'), (-7, -1.3, -26, -14, 'deck'), (-6, 6, -4, 10, 'deck'), (-6, -3.4, 10, 24, 'deck'), (-3.4, 3.4, 10, 15, 'dark')): box(x0, x1, 1.5, 1.6, z0, z1, m)
slab(-7, 7, -51, 24.2, 4.74, 4.78, 'ceil', (S1, S3))
slab(-8.1, 8.1, -50, -42, 4.95, 5.2, 'teak'); slab(-8.45, -6, -42, 33, 4.95, 5.2, 'teak'); slab(6, 8.45, -42, 33, 4.95, 5.2, 'teak'); slab(-6, 6, -42, -24, 4.95, 5.2, 'wood'); slab(-6, 6, -24, -4, 4.95, 5.2, 'marble', (S1, S2)); slab(-6, 6, -4, 22, 4.95, 5.2, 'carpet', (S3,)); slab(-6, 6, 22, 33, 4.95, 5.2, 'tile', (S3,))
slab(-6, 6, -42, 31, 8.34, 8.38, 'ceil', (S2,)); slab(-8.0, -6, -42, 33, 8.34, 8.38, 'white'); slab(6, 8.0, -42, 33, 8.34, 8.38, 'white')
slab(-8.15, 8.15, -42, -11, 8.5, 8.8, 'teak', (S2,)); slab(-8.15, -6.2, -11, 22, 8.5, 8.8, 'teak'); slab(6.2, 8.15, -11, 22, 8.5, 8.8, 'teak'); slab(-8.15, 8.15, 22, 33, 8.5, 8.8, 'carpet'); slab(-6.2, 6.2, -11, 22, 8.5, 8.8, 'deck')
slab(-8.15, 8.15, -13, 32.4, 11.95, 12.2, 'white'); slab(-7.7, 7.7, 22.2, 30.8, 11.9, 11.95, 'ceil')
x0, x1, z0, z1, h = PLAN['STAGE']; box(x0, x1, 5.2, 5.2 + h, z0, z1, 'wood', .02); box(x0, x1, 5.2, 5.2 + h - .03, z0 - .03, z0, 'gold')
# foredeck with winches, anchors chains and a bulwark
me = bpy.data.meshes.new('fore'); Z = [33, 37, 41, 44, 47, 50, 52.5, 55, 57, 58.6]; v = [B(s * max(.05, W(z, top(z)) - .06), top(z) - .15, rake(z, top(z))) for z in Z for s in (1, -1)]; me.from_pydata(v, [], [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(len(Z) - 1)]); add('fore', me, 'deck', 60)
box(-7.8, 7.8, 5.2, 6.6, 32.9, 33.05, 'white'); [(cyl(s * 2.2, top(43) + .35, 43, .42, 1.1, 'x', 'steel', seg=16), box(s * 2.2 - .8, s * 2.2 + .8, top(43) - .2, top(43) + .1, 42.4, 43.6, 'dark'), tube([(s * 2.2, top(43) + .6, 43.4), (s * 1.6, top(50) + .2, 50)], .06, 'dark'), cyl(s * 1.4, top(48) + .1, 47.5, .16, .7, 'y', 'dark', seg=10)) for s in (1, -1)]; box(-1.3, 1.3, top(37) - .3, top(37) + .55, 35.5, 38.5, 'white', .06); cyl(0, top(56) + 1.6, 56, .07, 3.4, 'y', 'white', seg=8)
# ---------- walls
def wall(d, x0, z0, x1, z1, k, y0=None, y1=None):
    a = Y[d]; lo = a if y0 is None else y0; hi = a + R if y1 is None else y1; al = abs(x1 - x0) < .01; X = (min(x0, x1), max(x0, x1)); Z = (min(z0, z1), max(z0, z1))
    def bx(y0, y1, m, t=.06, e=0):
        if y1 - y0 < .01: return
        if al: box(x0 - t, x0 + t, y0, y1, Z[0] - e, Z[1] + e, m)
        else: box(X[0] - e, X[1] + e, y0, y1, z0 - t, z0 + t, m)
    L = (Z[1] - Z[0]) if al else (X[1] - X[0])
    if k in ('e', 'u'): return
    if k == 'r':
        n = max(1, round(L / 1.6)); [(cyl(x0 + (x1 - x0) * i / n, a + .52, z0 + (z1 - z0) * i / n, .022, 1.04, 'y', 'steel', seg=6)) for i in range(n + 1)]
        for h, m, t in ((.25, 'steel', .012), (.5, 'steel', .012), (.75, 'steel', .012), (1.05, 'teak', .035)): bx(a + h - t, a + h + t, m, t * 1.3)
        return
    if k == 'g':
        bx(a, a + .5, 'white', .07); bx(a + 2.72, hi, 'white', .07); bx(a + .5, a + 2.72, 'glass', .012); n = max(1, round(L / 2.2))
        for i in range(n + 1): q = i / n; x = x0 + (x1 - x0) * q; z = z0 + (z1 - z0) * q; box(x - .05, x + .05, a + .5, a + 2.72, z - .05, z + .05, 'white')
        return
    if k == 'h': bx(lo, hi, 'white', .07); return
    vault = d == 0 and min(z0, z1) >= -4.01
    if d == 1 and al and abs(x0) == 6: box(x0, x0 + .08, a, hi, Z[0], Z[1], 'white')
    bx(lo, hi, 'armour' if vault else 'paper' if d == 1 and max(z0, z1) <= 22.01 else 'panel')
    if d == 1 and y0 is None: bx(a, a + .95, 'wains', .072); bx(a + .95, a + .99, 'gold', .078); bx(a + 2.98, a + 3.06, 'wood', .09)
    elif d == 0 and y0 is None: bx(a, a + .12, 'dark' if vault else 'steel', .068); bx(a + 1.12, a + 1.2, 'gold' if vault else 'navy', .064)
for w in PLAN['WALLS']: wall(*w)
for d, x0, z0, x1, z1 in PLAN['OPEN']: wall(d, x0, z0, x1, z1, 'h' if d == 2 or d == 1 and abs(x0) == 6 or z0 == -42 else 'w', Y[d] + 2.25)
for k, (d, x0, z0, x1, z1, h) in PLAN['DOORS'].items(): wall(d, x0, z0, x1, z1, 'h' if k == 'staff' else 'w', Y[d] + h)
# frames around every opening
for q in PLAN['OPEN'] + [v[:5] for v in PLAN['DOORS'].values()]:
    d, x0, z0, x1, z1 = q[:5]; h = 2.25; m = 'wood' if d == 1 else 'steel'
    for x, z in ((x0, z0), (x1, z1)): box(x - .09, x + .09, Y[d], Y[d] + h, z - .09, z + .09, m)
# ---------- doors that open
e = empty('door_staff', -1, Y[0], -51); box(.02, 1.98, .02, 2.18, -.035, .035, 'white', .01, parent=e); cyl(1, 1.55, 0, .22, .09, 'z', 'glass', seg=18, parent=e); box(1.75, 1.85, 1.0, 1.12, -.09, .09, 'steel', parent=e)
e = empty('door_sec', 0, Y[0], -4); box(-1, 1, .02, 2.28, -.06, .06, 'vaultsteel', .02, parent=e); [box(-.9, .9, .3 + i * .5, .34 + i * .5, -.075, .075, 'dark', parent=e) for i in range(4)]; box(.62, .82, 1.05, 1.35, -.1, -.06, 'dark', parent=e); box(.65, .79, 1.2, 1.32, -.106, -.1, 'red', parent=e)
e = empty('door_stage', 3, Y[1], 22); box(.02, 1.58, .02, 2.18, -.035, .035, 'wood', .01, parent=e); box(1.36, 1.44, 1.0, 1.12, -.09, .09, 'gold', parent=e)
e = empty('vault_door', -1.1, Y[0], 10); box(.02, 2.18, .02, 2.38, -.05, .22, 'vaultsteel', .03, parent=e); cyl(1.1, 1.25, -.1, .82, .1, 'z', 'steel', seg=36, parent=e, bevel=.02); [cyl(1.1 + math.cos(i * math.pi / 4) * .95, 1.25 + math.sin(i * math.pi / 4) * .95, -.08, .05, .1, 'z', 'dark', seg=8, parent=e) for i in range(8)]
q = empty('dial', 1.1, 1.25, -.17, e); cyl(0, 0, 0, .3, .06, 'z', 'dark', seg=32, parent=q); [box(-.012 + math.sin(i * math.pi / 6) * .25, .012 + math.sin(i * math.pi / 6) * .25, math.cos(i * math.pi / 6) * .25 - .03, math.cos(i * math.pi / 6) * .25 + .03, -.045, -.03, 'white', parent=q) for i in range(12)]; box(-.025, .025, .02, .2, -.05, -.03, 'gold', parent=q)
[tube([(1.1, 1.25, -.24), (1.1 + math.cos(a) * .55, 1.25 + math.sin(a) * .55, -.24)], .028, 'gold', parent=e) for a in [i * math.pi * 2 / 5 + .3 for i in range(5)]]
for i in range(5):  # shelves with deposit boxes in the strongroom, and the stand for the stone
    y = 1.6 + i * .5; box(-3.3, -2.8, y + .02, y + .46, 10.3, 14.8, 'vaultsteel'); box(2.8, 3.3, y + .02, y + .46, 10.3, 14.8, 'vaultsteel')
    for j in range(8): [box(s * 2.79 - .01, s * 2.79 + .01, y + .2, y + .26, 10.5 + j * .55, 10.8 + j * .55, 'dark') for s in (1, -1)]
cyl(0, 2.0, 13.4, .34, .8, 'y', 'dark', seg=20, r2=.28); cyl(0, 2.42, 13.4, .36, .05, 'y', 'gold', seg=20)
# ---------- stairs
for d, x0, x1, z0, z1, s in PLAN['STAIRS']:
    n = 18; zz = (z1 - z0) / n; hh = (Y[d + 1] - Y[d]) / n; m = 'teak' if d == 1 else 'steel' if x0 < 0 else 'tile'
    for i in range(n): a = z0 + i * zz if s > 0 else z1 - (i + 1) * zz; box(x0, x1, Y[d] + i * hh, Y[d] + (i + 1) * hh, a, a + zz, m)
    P = lambda t, h: (Y[d] + (Y[d + 1] - Y[d]) * t + h, z0 + (z1 - z0) * (t if s > 0 else 1 - t))
    for x in (x0 + .04, x1 - .04): tube([(x, *P(0, .95)), (x, *P(1, .95))], .025, 'gold' if d == 1 or x0 > 0 else 'steel'); [cyl(x, P(t, .47)[0], P(t, 0)[1], .014, .95, 'y', 'steel', seg=6) for t in (0, .25, .5, .75, 1)]
    if x0 > 0 or d == 1:  # the closed side under the stairs
        x = x0 - .08 if x0 > 0 else x1 + .08; a = P(.28, 0)[1]; b = P(1, 0)[1]; poly([(a, Y[d]), (b, Y[d]), (b, Y[d + 1] - .3), (a, P(.28, -.1)[0])], 'x', x - .03, x + .03, 'paper' if d == 1 else 'panel')
# ---------- furniture
def chair(x, y, z, a=0, m='seat', leg='gold'):
    c, s = math.cos(a), math.sin(a)
    def p(x0, x1, y0, y1, z0, z1, mm): o = box(x0, x1, y0, y1, z0, z1, mm); o.rotation_euler = (0, 0, a); o.location = B(x, y, z)
    p(-.24, .24, .42, .5, -.24, .24, m); p(-.24, .24, .5, .98, -.27, -.2, m); [p(u * .21 - .018, u * .21 + .018, 0, .42, w * .21 - .018, w * .21 + .018, leg) for u in (1, -1) for w in (1, -1)]
for d, x0, x1, z0, z1, h, k in PLAN['THINGS']:
    y = Y[d]; cx = (x0 + x1) / 2; cz = (z0 + z1) / 2
    if k == 'counter': box(x0 + .05, x1 - .05, y, y + h - .05, z0, z1, 'white'); box(x0, x1, y + h - .05, y + h, z0, z1, 'steel'); [cyl(cx + u * .3, y + h + .01, z0 + 1.5 + i * .8, .16, .02, 'y', 'dark', seg=16) for i in range(4) for u in (1, -1)]; [cyl(cx - .1, y + h + .12, z1 - 1.2 - i * .6, .17 - i * .02, .22, 'y', 'steel', seg=16) for i in range(3)]; box(x0 - .1, x1 + .1, y + 2.35, y + 2.75, z0 + 1, z0 + 5, 'steel', .02)
    elif k in ('oven', 'fridge'): [(box(x0, x1, y, y + h, z0 + i * 2 + .02, z0 + i * 2 + 1.98, 'steel', .02), box(*((x0 - .02, x0) if x0 > 0 else (x1, x1 + .02)), y + .9, y + 1.6, z0 + i * 2 + .3, z0 + i * 2 + 1.7, 'dark')) for i in range(int((z1 - z0) / 2))]
    elif k == 'lockers': [(box(x0, x1, y, y + h, z0 + i * .62 + .01, z0 + i * .62 + .61, 'navy'), box(x0 - .01, x0, y + 1.5, y + 1.6, z0 + i * .62 + .2, z0 + i * .62 + .42, 'steel')) for i in range(11)]
    elif k == 'bench': box(x0, x1, y + h - .06, y + h, z0, z1, 'wood'); [box(q - .04, q + .04, y, y + h - .06, z0 + .1, z1 - .1, 'steel') for q in (x0 + .2, x1 - .2)]
    elif k == 'panels': box(x0, x1, y, y + h, z0, z1, 'dark'); [box(x1, x1 + .02, y + .5 + (i % 4) * .35, y + .72 + (i % 4) * .35, z0 + .4 + (i // 4) * 1.1, z0 + 1.1 + (i // 4) * 1.1, ('screen', 'ledg', 'dark', 'ledr')[(i * 7 + i // 4) % 4]) for i in range(32)]
    elif k == 'console': box(x0, x1, y, y + h - .15, z0, z1, 'dark', .03); poly([(z0, 0), (z0, 0)], 'x', 0, 0, 'dark') if False else None; [box(x0 + .1, x1 - .1, y + h - .16, y + h - .1, z0 + .3 + i * 1.4, z0 + 1.4 + i * 1.4, ('screen', 'ledg')[i % 2]) for i in range(4)]
    elif k == 'crates': [box(cx - .4 + (i % 2) * .1, cx + .4, y + i * .5, y + i * .5 + .48, z0 + (i % 2) * .15, z1 - .1, 'wood', .02) for i in range(2)]
    elif k == 'bar': box(x0 + .1, x1, y, y + h - .06, z0, z1, 'wood'); box(x0, x1 + .12, y + h - .06, y + h, z0 - .05, z1 + .05, 'dark', .015); tube([(x1 + .1, y + .2, z0), (x1 + .1, y + .2, z1)], .025, 'gold'); [(cyl(x1 + .6, y + .72, z0 + .8 + i * 1.35, .19, .08, 'y', 'seat', seg=16), cyl(x1 + .6, y + .35, z0 + .8 + i * 1.35, .025, .7, 'y', 'gold', seg=8), cyl(x1 + .6, y + .015, z0 + .8 + i * 1.35, .2, .03, 'y', 'gold', seg=16)) for i in range(7)]; [(box(-5.9, -5.55, y + 1 + r * .45, y + 1.03 + r * .45, z0, z1, 'gold'), [cyl(-5.72, y + 1.18 + r * .45, z0 + .3 + i * .42, .045, .3, 'y', ('bottle', 'brandy', 'white')[(i * 5 + r) % 3], seg=8) for i in range(23)]) for r in range(3)]; box(-5.95, -5.92, y + .9, y + 2.5, z0, z1, 'amber')
    elif k == 'table': cyl(cx, y + h, cz, .5, .04, 'y', 'dark', seg=24); cyl(cx, y + h / 2, cz, .04, h, 'y', 'gold', seg=8); cyl(cx, y + .015, cz, .26, .03, 'y', 'gold', seg=20); [chair(cx + math.sin(a) * .85, y, cz + math.cos(a) * .85, a + math.pi) for a in (.6, 2.7, 4.6)]; cyl(cx, y + h + .1, cz, .05, .14, 'y', 'lamp', seg=10)
    elif k == 'desk': box(x0, x1, y, y + h - .05, z0, z1, 'wood'); box(x0 - .06, x1, y + h - .05, y + h, z0 - .05, z1 + .05, 'dark', .01); box(x0 - .01, x0, y + .5, y + .54, z0, z1, 'gold')
    elif k == 'office': box(x0, x1, y + h - .05, y + h, z0, z1, 'wood'); [box(q, q + .08, y, y + h - .05, z0, z1, 'wood') for q in (x0, x1 - .08)]; box(cx - .34, cx + .34, y + h + .12, y + h + .55, z0 + .3, z0 + .34, 'dark'); box(cx - .31, cx + .31, y + h + .15, y + h + .52, z0 + .34, z0 + .345, 'screen'); chair(cx, y, z1 + .55, math.pi, 'dark', 'steel')
    elif k == 'sofa': box(x0, x1, y, y + .42, z0, z1, 'seat', .06); box(x0, x1, y + .42, y + .85, cz - .16, cz + .16, 'seat', .06)
    elif k == 'paddles': box(x0, x1, y, y + h - .04, z0, z1, 'wood'); box(x0 - .04, x1 + .04, y + h - .04, y + h, z0 - .04, z1 + .04, 'gold'); [(cyl(x0 + .4 + i * .4, y + h + .3, cz, .13, .02, 'z', 'white', seg=20), box(x0 + .385 + i * .4, x0 + .415 + i * .4, y + h, y + h + .2, cz - .01, cz + .01, 'wood')) for i in range(5)]
    elif k == 'lectern': y += PLAN['STAGE'][4]; box(x0, x1, y, y + h - .2, z0 + .1, z1 - .1, 'wood', .02); box(x0 - .1, x1 + .1, y + h - .2, y + h - .14, z0, z1, 'gold'); cyl(cx, y + h + .05, cz, .012, .4, 'y', 'dark', seg=6)
    elif k == 'pedestal': y += PLAN['STAGE'][4]; box(x0 + .15, x1 - .15, y, y + h - .1, z0 + .15, z1 - .15, 'dark', .02); box(x0 + .1, x1 - .1, y + h - .1, y + h - .05, z0 + .1, z1 - .1, 'gold'); box(x0 + .2, x1 - .2, y + h - .05, y + h + .55, z0 + .2, z1 - .2, 'glass')
    elif k == 'sink': box(x0, x1, y, y + h - .05, z0, z1, 'steel', .01); box(x0, x1, y + h - .05, y + h, z0 - .04, z1, 'steel'); [(box(x0 + .5 + i * 1.5, x0 + 1.4 + i * 1.5, y + h - .02, y + h + .004, z0 + .08, z1 - .14, 'dark'), tube([(x0 + .95 + i * 1.5, y + h, z1 - .08), (x0 + .95 + i * 1.5, y + h + .42, z1 - .08), (x0 + .95 + i * 1.5, y + h + .42, z0 + .3), (x0 + .95 + i * 1.5, y + h + .3, z0 + .3)], .018, 'steel')) for i in range(3)]; [box(x0, x1, y + 1.5 + i * .42, y + 1.53 + i * .42, z1 - .34, z1, 'steel') for i in range(2)]; [cyl(x0 + .3 + i * .36, y + 1.56 + (i % 2) * .42 + j * .025, z1 - .18, .13, .02, 'y', 'cloth', seg=14) for i in range(12) for j in range(4)]
    elif k == 'trolley': [box(x0, x1, y + q, y + q + .03, z0, z1, 'steel', .008) for q in (.15, .5, h - .06)]; [cyl(q, y + h / 2, w, .018, h, 'y', 'steel', seg=8) for q in (x0 + .04, x1 - .04) for w in (z0 + .04, z1 - .04)]; [(cyl(x0 + .3 + i * .55, y + h - .02, cz, .19, .02, 'y', 'cloth', seg=18), cyl(x0 + .3 + i * .55, y + h + .06, cz, .16, .14, 'y', 'steel', seg=18, r2=.07)) for i in range(2)]
    elif k == 'pump': box(x0, x1, y, y + .18, z0, z1, 'dark'); cyl(cx + .3, y + .68, cz, .44, x1 - x0 - .9, 'x', 'pipe', seg=22, bevel=.03); [cyl(cx + .3 + q, y + .68, cz, .49, .07, 'x', 'steel', seg=22) for q in (-.55, 0, .55)]; cyl(x0 + .25, y + .68, cz, .2, .5, 'x', 'fire', seg=16); tube([(x0 + .12, y + .8, cz), (x0 + .12, y + 2.6, cz), (x0 + .12, y + 2.6, z1 + 3)], .07, 'pipe'); tube([(x1 - .2, y + 1, cz), (x1 - .2, y + 2.8, cz), (x1 - .2, y + 2.8, z1 + 9)], .055, 'fire')
    elif k == 'watch': box(x0, x1, y + h - .05, y + h, z0, z1, 'dark', .01); [box(x0, x1, y, y + h - .05, q, q + .05, 'steel') for q in (z0, z1 - .05)]; [(box(x0 + .12, x0 + .17, y + h + .1, y + h + .5, z0 + .2 + i * .8, z0 + .9 + i * .8, 'dark', .01), box(x0 + .17, x0 + .175, y + h + .13, y + h + .47, z0 + .23 + i * .8, z0 + .87 + i * .8, 'screen'), box(x0 + .1, x0 + .24, y + h, y + h + .1, z0 + .5 + i * .8, z0 + .6 + i * .8, 'dark')) for i in range(3)]; box(x1 - .3, x1 - .08, y + h, y + h + .02, cz - .2, cz + .25, 'dark'); cyl(x1 - .2, y + h + .06, z1 - .3, .04, .1, 'y', 'cloth', seg=12); chair(x1 + .42, y, cz, math.pi / 2, 'dark', 'steel')
    elif k == 'rack': [box(x0, x1, y + q, y + q + .03, z0, z1, 'steel') for q in (.1, .72, 1.34, 1.96)]; [box(q - .02, q + .02, y, y + h, w - .02, w + .02, 'steel') for q in (x0 + .02, x1 - .02) for w in (z0 + .02, cz, z1 - .02)]; [box(x0 + .06, x1 - .06, y + .13 + j * .62, y + .13 + j * .62 + .28 + (i * 7 + j * 3) % 4 * .05, z0 + .12 + i * .58, z0 + .6 + i * .58, ('card', 'navy', 'cloth', 'card', 'steel')[(i * 3 + j) % 5], .008) for i in range(7) for j in range(3)]
    elif k == 'piano': poly([(x0, z0), (x1, z0), (x1, z0 + .9), (x1 - .35, z1 - .5), (x1 - .95, z1), (x0 + .35, z1), (x0, z1 - .4)], 'z', 0, .3, 'piano') if False else None; box(x0, x1, y + .62, y + .95, z0 + .55, z1 - .35, 'piano', .03); cyl(cx - .28, y + .785, z1 - .6, .72, .33, 'y', 'piano', seg=28); box(x0, x1, y + .62, y + .74, z0 + .2, z0 + .6, 'piano', .01); box(x0 + .08, x1 - .08, y + .74, y + .765, z0 + .24, z0 + .5, 'cloth'); [box(x0 + .12 + i * .075, x0 + .155 + i * .075, y + .765, y + .775, z0 + .34, z0 + .5, 'dark') for i in range(24) if i % 7 not in (2, 6)]; [cyl(q, y + .31, w, .05, .62, 'y', 'piano', seg=10) for q, w in ((x0 + .2, z0 + .65), (x1 - .2, z0 + .65), (cx - .2, z1 - .25))]; box(x0 + .05, x1 - .05, y + .97, y + .985, z0 + .6, z1 - .4, 'piano'); box(cx - .4, cx + .4, y + .42, y + .5, z0 - .5, z0 - .1, 'dark', .02); [box(q, q + .04, y, y + .42, z0 - .46, z0 - .14, 'dark') for q in (cx - .36, cx + .32)]
    elif k in ('plant', 'planter'):
        cyl(cx, y + .24, cz, .2 if k == 'plant' else .36, .48, 'y', 'gold' if k == 'plant' else 'cloth', seg=18, r2=.28 if k == 'plant' else .4); cyl(cx, y + .47, cz, .25, .02, 'y', 'dark', seg=16)
        for i in range(15):
            a = i * 2.4; l = .62 + (i % 4) * .17; w = .075; hh = 1.05 + (i % 5) * .16; me = bpy.data.meshes.new('leaf'); c, q = math.cos(a), math.sin(a); P = [(0, .5, 0), (.34, .5 + hh * .62, .7), (.72, .5 + hh * .86, 1), (1, .5 + hh * .72, .15)]; vv = []
            for t, yy, k2 in P: vv += [B(cx + c * t * l - q * w * k2, y + yy, cz + q * t * l + c * w * k2), B(cx + c * t * l + q * w * k2, y + yy, cz + q * t * l - c * w * k2)]
            me.from_pydata(vv + [v + Vector((0, 0, -.004)) for v in vv], [], [(j * 2, j * 2 + 1, j * 2 + 3, j * 2 + 2) for j in range(3)] + [(8 + j * 2, 8 + j * 2 + 2, 8 + j * 2 + 3, 8 + j * 2 + 1) for j in range(3)]); add('leaf', me, 'leaf', 60)
    elif k == 'ropes': [(cyl(x0 + i * (x1 - x0) / 5, y + .46, cz, .02, .92, 'y', 'gold', seg=10), cyl(x0 + i * (x1 - x0) / 5, y + .02, cz, .15, .04, 'y', 'gold', seg=16), cyl(x0 + i * (x1 - x0) / 5, y + .94, cz, .04, .05, 'y', 'gold', seg=10)) for i in range(6)]; [tube([(x0 + (i + t) * (x1 - x0) / 5, y + .86 - math.sin(t * math.pi) * .2, cz) for t in (0, .17, .33, .5, .67, .83, 1)], .022, 'seat', seg=8) for i in range(5)]
    elif k == 'lots': box(x0, x1, y, y + .12, z0, z1, 'card'); [box(x0 + .12 + i * .34, x0 + .17 + i * .34, y + .12, y + h - (i % 3) * .2, z0 + .1, z1 - .2 - (i % 2) * .3, 'gold') for i in range(int((x1 - x0) / .34))]; box(x0 + .1, x0 + .8, y + .12, y + .7, z1 - .1, z1, 'card')
    elif k == 'chairs': [chair(x0 + .42 + i * .855, y, z0 + .4, 0) for i in range(4)]
    elif k == 'pool': box(x0 - .35, x1 + .35, y, y + h, z0 - .35, z0, 'tile', .02); box(x0 - .35, x1 + .35, y, y + h, z1, z1 + .35, 'tile', .02); box(x0 - .35, x0, y, y + h, z0, z1, 'tile', .02); box(x1, x1 + .35, y, y + h, z0, z1, 'tile', .02); box(x0, x1, y + .02, y + h - .1, z0, z1, 'pool')
    elif k == 'loungers': [(box(x0, x1 - .5, y + .3, y + .36, z0 + .3 + i * 2.2, z0 + 1 + i * 2.2, 'canvas', .02), poly([(0, 0), (.6, .5), (.6, .56), (0, .06)], 'z', 0, 0, 'canvas') if False else box(x1 - .5, x1, y + .3, y + .62, z0 + .3 + i * 2.2, z0 + 1 + i * 2.2, 'canvas', .06), [box(q, q + .05, y, y + .3, z0 + .35 + i * 2.2, z0 + .95 + i * 2.2, 'steel') for q in (x0 + .1, x1 - .3)]) for i in range(4)]
    elif k == 'helm': box(x0, x1, y, y + h - .15, z0 + .1, z1, 'dark', .04); [box(x0 + .25 + i * 1.02, x0 + 1.15 + i * 1.02, y + h - .15, y + h + .3, z1 - .35, z1 - .3, 'screen') for i in range(6)]; box(x0, x1, y + h - .16, y + h - .12, z0, z1 - .3, 'steel'); q = cyl(0, y + h + .1, z0 - .02, .3, .04, 'z', 'wood', seg=28); [chair(u, y, z0 - 1.1, 0, 'dark', 'steel') for u in (1.6, -1.6)]
    elif k == 'skybar': box(x0, x1, y, y + h - .06, z0, z1, 'wood'); box(x0 - .15, x1 + .15, y + h - .06, y + h, z0 - .15, z1 + .15, 'tile', .02); [cyl(u * 1.1, y + 1.3, cz + w * .95, .04, 2.6, 'y', 'white', seg=8) for u in (1, -1) for w in (1, -1)]; box(x0 - .5, x1 + .5, y + 2.6, y + 2.68, z0 - .5, z1 + .5, 'canvas'); box(x0 - .4, x1 + .4, y + 2.56, y + 2.6, z0 - .4, z1 + .4, 'lamp')
# the auction hall: gold curtain wall, pictures, chandeliers; the lobby: pillars
[box(-3.3 + i * .28, -3.1 + i * .28, 5.6, 8.3, 21.86, 21.93, 'seat') for i in range(22)]
for z in (1, 7, 13): cyl(0, 8.05, z, .75, .05, 'y', 'gold', seg=28); [cyl(math.cos(i * math.pi / 5) * .66, 7.93, z + math.sin(i * math.pi / 5) * .66, .05, .18, 'y', 'lamp', seg=8) for i in range(10)]; cyl(0, 8.2, z, .02, .3, 'y', 'gold', seg=6)
[(cyl(s * 2.0, 6.75, z, .2, 3.1, 'y', 'pillar', seg=18), cyl(s * 2.0, 5.3, z, .27, .2, 'y', 'gold', seg=18), cyl(s * 2.0, 8.2, z, .27, .2, 'y', 'gold', seg=18)) for s in (1, -1) for z in (-6.4, -23)]
# crew deck: closed cabin doors, pipes, handrails and what stands ready for a fire
def cabin(x, z, s, y=Y[0], m='white'): box(*sorted((x, x + s * .035)), y, y + 2.05, z - .44, z + .44, m); [box(*sorted((x, x + s * .06)), y, y + 2.12, z + q - .05, z + q + .05, 'steel') for q in (-.47, .47)]; box(*sorted((x, x + s * .06)), y + 2.05, y + 2.13, z - .52, z + .52, 'steel'); box(*sorted((x + s * .035, x + s * .1)), y + .98, y + 1.02, z + .24, z + .36, 'steel'); box(*sorted((x + s * .035, x + s * .042)), y + 1.55, y + 1.67, z - .12, z + .12, 'gold')
[cabin(1.24, z, -1) for z in (-23.4, -20.6)]; [cabin(-1.24, z, 1) for z in (-32.8, -29.4, -12, -8.4)]
for x, r0, m in ((-1.08, .05, 'pipe'), (-.93, .032, 'fire'), (1.06, .06, 'pipe'), (.9, .025, 'gold')): tube([(x, 4.56, -34.9), (x, 4.56, -4.1)], r0, m); [box(x - .09, x + .09, 4.56 + r0, 4.74, z - .02, z + .02, 'steel') for z in range(-33, -4, 4)]
for a, b in ((-34.7, -21.3), (-19.1, -4.3)): tube([(-1.19, 2.52, a), (-1.19, 2.52, b)], .022, 'steel')
for a, b in ((-34.7, -30.3), (-28.1, -16.9), (-14.7, -4.3)): tube([(1.19, 2.52, a), (1.19, 2.52, b)], .022, 'steel')
def ext(x, z, y, s): cyl(x + s * .1, y + .62, z, .075, .5, 'y', 'fire', seg=14, bevel=.02); cyl(x + s * .1, y + .92, z, .03, .1, 'y', 'dark', seg=8); box(*sorted((x, x + s * .03)), y + .3, y + 1.05, z - .1, z + .1, 'cloth')
ext(-1.24, -26.4, Y[0], 1); ext(1.24, -7, Y[0], -1); ext(-6.94, -36.6, Y[0], 1); ext(5.94, -8.4, Y[0], -1) if False else None
box(1.12, 1.25, 2.5, 3.2, -18.9, -18.2, 'fire', .01); cyl(1.11, 2.85, -18.55, .22, .02, 'x', 'steel', seg=20)
# kitchen: pans over the counters. Changing room: white jackets on a rail, a mirror
for s in (1, -1): tube([(s * 2.8, 3.72, -41.6), (s * 2.8, 3.72, -38)], .018, 'steel'); [tube([(s * 2.8, 4.74, z), (s * 2.8, 3.72, z)], .008, 'steel') for z in (-41.4, -38.2)]; [(cyl(s * 2.8, 3.33 - (i % 3) * .03, -41.2 + i * .5, .15 + (i % 3) * .025, .07, 'z', ('steel', 'dark', 'gold')[i % 3], seg=18), box(s * 2.8 - .012, s * 2.8 + .012, 3.42, 3.73, -41.21 + i * .5, -41.19 + i * .5, 'dark')) for i in range(7)]
tube([(1.6, 3.42, -25.3), (5.7, 3.42, -25.3)], .018, 'steel'); [(box(1.9 + i * .52, 1.96 + i * .52, 2.42, 3.3, -25.52, -25.1, 'cloth', .02), box(1.89 + i * .52, 1.97 + i * .52, 3.28, 3.34, -25.4, -25.2, 'dark')) for i in range(7)]
box(2.2, 4.4, 2.6, 3.7, -32.93, -32.9, 'glass'); box(2.1, 4.5, 2.5, 2.56, -32.9, -32.6, 'steel'); [box(2.14, 4.46, q, q + .04, -32.93, -32.88, 'lamp') for q in (3.74,)]
# strongroom hall: cameras, a red lamp over the vault, light strips along the floor
for x, z in ((-5.7, 9.7), (5.7, 9.7), (5.7, -3.7), (-5.7, -3.7)): cyl(x, 4.68, z, .1, .1, 'y', 'white', seg=14); cyl(x, 4.6, z, .075, .07, 'y', 'dark', seg=14, r2=.03); box(x - .012, x + .012, 4.62, 4.64, z - .1, z - .09, 'red')
box(-.35, .35, 4.12, 4.26, 9.86, 9.93, 'red', .02); [box(*sorted((s * 5.9, s * 5.93)), 1.72, 1.75, -3.8, 9.8, 'screen') for s in (1, -1)]; [box(-1.16 - .1, 1.16 + .1, 1.6, 1.606, 7.9 + i * .16, 7.98 + i * .16, 'gold') for i in range(3)]
# public rooms: curtains between the windows, lamps on the walls, rings on the promenade, lights over the bar
for s in (1, -1):
    for a, b in ((-42, -33), (-31, -9.4), (-6.6, 9)):
        n = round((b - a) / 2.2)
        for i in range(n + 1):
            z = a + (b - a) * i / n
            if s < 0 and -40 < z < -28 or s > 0 and -22.7 < z < -16.1: continue  # the shelves of the bar stand here
            [cyl(s * (5.86 - .03 * (j % 2)), 6.76, z + (j - 1.5) * .075, .045, 2.4, 'y', 'seat', seg=6) for j in range(4)]
    for z in (-36, -14, 6): tube([(s * 7.83, 5.88 + math.cos(a) * .3, z + math.sin(a) * .3) for a in [i * math.pi / 8 for i in range(17)]], .055, 'orange', seg=8)
    for z in (12.6, 14.6): box(*sorted((s * 5.93, s * 5.8)), 7.0, 7.05, z - .05, z + .05, 'gold'); cyl(s * 5.8, 7.16, z, .06, .2, 'y', 'lamp', seg=10, r2=.09)
[(tube([(-4.2, 8.34, z), (-4.2, 7.35, z)], .01, 'dark'), cyl(-4.2, 7.28, z, .12, .14, 'y', 'gold', seg=14, r2=.05), cyl(-4.2, 7.2, z, .07, .03, 'y', 'lamp', seg=10)) for z in (-38, -36, -34, -32, -30)]
[(cyl(cx + u, Y[1] + .8 + q, cz + w, .03, .12, 'y', 'glass', seg=8)) for cx, cz in ((1.7, -38.1), (4.3, -35.1), (1.7, -29.1), (4.3, -27.3)) for u, w, q in ((.22, .1, .04), (-.18, .2, .04))]
box(-2.6, 2.6, 5.2, 5.215, -16.4, -11.2, 'carpet'); box(-2.7, 2.7, 5.2, 5.21, -16.5, -11.1, 'gold'); cyl(0, 8.05, -13.7, .9, .05, 'y', 'gold', seg=28); [cyl(math.cos(i * math.pi / 6) * .8, 7.93, -13.7 + math.sin(i * math.pi / 6) * .8, .045, .2, 'y', 'lamp', seg=8) for i in range(12)]; cyl(0, 8.2, -13.7, .02, .3, 'y', 'gold', seg=6)
# sun deck: parasols
for x, z in ((6.3, -33.8), (-6.3, -33.8), (6.3, -29.4), (-6.3, -29.4)): cyl(x, 10.05, z, .03, 2.5, 'y', 'steel', seg=8); cyl(x, 11.2, z, 1.35, .42, 'y', 'canvas', seg=12, r2=.03)
# lamps in the ceilings
for d, L in ((0, [(x, z) for x in (-4.6, 0, 4.6) for z in range(-48, -36, 4)] + [(0, z) for z in range(-33, -4, 5)] + [(4, -29), (4, -14), (-4, -23), (-4, -17), (-3.5, 0), (3.5, 0), (-3.5, 6), (3.5, 6), (-4.7, 13), (0, 12.6)]), (1, [(x, z) for x in (-2.2, 2.6) for z in range(-40, -24, 4)] + [(x, z) for x in (-1.2, 2.6) for z in (-21, -13)] + [(x, z) for x in (-3.6, 3.6) for z in (-1, 4, 10)] + [(0, 25), (0, 29)] + [(s * 6.95, z) for s in (1, -1) for z in range(-40, 32, 6)]), (2, [(-4, 26), (4, 26)])):
    for x, z in L: box(x - .3, x + .3, Y[d] + R - .06 + (.0 if abs(x) < 6 or d != 1 else -.02), Y[d] + R - .02, z - .3, z + .3, 'lamp')
# ---------- outside: portholes, cabins, upper decks, funnel, mast, lifeboats
for s in (1, -1):
    for i in range(38):
        z = -48.5 + i * 2.1
        if -16 < z < -5 and s < 0 or z > 27 or 7 < z < 17: continue
        x = s * (W(z, 3.5) + .0); box(*sorted((x - s * .05, x + s * .025)), 3.25, 3.85, z - .36, z + .36, 'win'); 
    for i in range(16): z = -10.6 + i * 2.05; X = s * 6.2; box(*sorted((X + s * .06, X + s * .09)), 9.4, 11.2, z - .55, z + .55, 'win' if (i * 7 + (s > 0)) % 4 else 'dark')
    for i in range(12): z = -7.6 + i * 2.2; X = s * 6.0; box(*sorted((X, X + s * .03)), 12.4, 14.5, z - .8, z + .8, 'win' if (i * 5 + (s > 0) * 2) % 3 else 'dark'); box(*sorted((X, X + s * 1.6)), 12.2, 14.9, z + 1.06, z + 1.14, 'white')
    box(*sorted((s * 7.55, s * 7.6)), 12.25, 13.2, -9, 19, 'glass'); box(*sorted((s * 7.52, s * 7.63)), 13.2, 13.26, -9, 19, 'steel')
    for i in range(7): z = -.6 + i * 2.1; box(*sorted((s * 4.5, s * 4.53)), 15.9, 17.1, z - .6, z + .6, 'win' if i % 3 else 'dark')
    for z in (-6, 4, 14):  # lifeboats on their cranes
        S = [(z + q * 3.6, [(s * 9.0 + math.cos(a) * 1.15 * w, 10.9 + (math.sin(a) * 1.05 if math.sin(a) < 0 else math.sin(a) * .85) * h) for a in [i * math.pi / 6 for i in range(12)]]) for q, w, h in ((-1, .12, .4), (-.86, .62, .8), (-.5, .95, 1), (0, 1, 1), (.5, .95, 1), (.86, .62, .8), (1, .12, .4))]; loft(S, 'orange', 'boat', 60); box(s * 9.0 - 1.17, s * 9.0 + 1.17, 10.85, 10.95, z - 2.6, z + 2.6, 'white'); [tube([(s * 7.9, 12.1, z + q * 2.7), (s * 8.6, 12.6, z + q * 2.7), (s * 9.0, 12.5, z + q * 2.7), (s * 9.0, 11.8, z + q * 2.7)], .07, 'white') for q in (1, -1)]
    box(*sorted((s * 7.9, s * 9.3)), 8.8, 9.9, 26.2, 30.2, 'white', .05); box(*sorted((s * 9.28, s * 9.32)), 9.9, 11.3, 26.2, 30.2, 'glass'); [box(*sorted((s * 7.95, s * 9.3)), 9.9, 11.3, z, z + .04, 'glass') for z in (26.2, 30.16)]; [box(*sorted((s * 9.24, s * 9.36)), 9.9, 11.3, z - .05, z + .05, 'white') for z in (26.25, 28.2, 30.15)]; box(*sorted((s * 7.8, s * 9.5)), 11.3, 11.5, 26, 30.5, 'white', .03)
box(-6, 6, 12.2, 15.2, -9.5, 19.5, 'white'); slab(-7.9, 7.9, -11, 21, 15.0, 15.25, 'white'); box(-4.5, 4.5, 15.25, 17.8, -2, 15, 'white'); slab(-5.4, 5.4, -3, 16.4, 17.8, 18, 'white')
[box(-5.6 + i * 1.6, -4.4 + i * 1.6, 12.6, 14.5, 19.5, 19.53, 'win' if i % 3 else 'dark') for i in range(8)]; [box(-4 + i * 1.5, -2.9 + i * 1.5, 15.9, 17.2, 15, 15.03, 'win') for i in range(6)]
poly([(31.0, 11.95), (32.4, 12.2), (32.4, 12.45), (31, 12.45)], 'x', -8.1, 8.1, 'navy')
F = [(y, [(x * (1 - .1 * t), -7.2 - 1.6 * t + z) for x, z in [(math.cos(a) * 2.2, math.sin(a) * 3.1) for a in [i * math.pi / 10 for i in range(20)]]]) for t, y in ((0, 15.2), (.6, 19.6), (.72, 20.4), (.86, 21.2), (1, 22.2))]
def stack(a, b, m):
    me = bpy.data.meshes.new('f'); v = [B(x, y, z) for y, o in F[a:b + 1] for x, z in o]; n = 20; f = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(b - a) for k in range(n)] + [tuple(range((b - a) * n, (b - a + 1) * n))]; me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); add('f', me, m, 50)
stack(0, 1, 'navy'); stack(1, 2, 'gold'); stack(2, 3, 'navy'); stack(3, 4, 'dark')
poly([(7.5, 18), (9.6, 18), (8.7, 24.4), (8.1, 24.4)], 'x', -.28, .28, 'white', .03); box(-2.6, 2.6, 21.2, 21.36, 8.1, 8.6, 'white'); [cyl(s * 2.4, 21.9, 8.35, .05, 1.2, 'y', 'white', seg=6) for s in (1, -1)]; cyl(0, 25.4, 8.4, .05, 2.2, 'y', 'white', seg=6); box(-.12, .12, 26.4, 26.6, 8.28, 8.52, 'lamp')
q = empty('radar', 0, 23.4, 9.2); box(-1.5, 1.5, -.12, .12, -.1, .1, 'white', .03, parent=q)
for s in (1, -1): o = add('dome', (lambda me: (lambda bm: (bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=12, radius=1.1), bm.transform(Matrix.Translation(B(s * 3, 18.9, 2.2))), bm.to_mesh(me), bm.free(), me)[-1])(bmesh.new()))(bpy.data.meshes.new('dome')), 'white', 60)
# side ladder with its landing on the water, at the gate for guests
box(-10.3, -8.55, .7, .82, -15.4, -12.8, 'teak'); [tube([(-10.25, .8, z), (-10.25, 1.8, z)], .025, 'steel') for z in (-15.3, -14.1, -12.9)]; tube([(-10.25, 1.8, -15.3), (-10.25, 1.8, -12.9), (-9.7, 6.2, -7.2), (-8.4, 6.2, -7.0)], .025, 'steel'); [box(-9.75, -8.6, .8 + i * .245, .85 + i * .245, -12.9 + i * .315, -12.6 + i * .315, 'teak') for i in range(18)]; box(-9.75, -7.9, 5.1, 5.2, -9.2, -6.8, 'teak')
[tube([(s * 5.0, 1.7, -51.25), (s * 5.0, 5.9, -50.3)], .03, 'steel') for s in (.94, 1.06)]; [tube([(4.7, 2.0 + i * .33, -51.18 + i * .075), (5.3, 2.0 + i * .33, -51.18 + i * .075)], .018, 'steel') for i in range(11)]
[tube([(s, 5.3, -42.25), (s, 9.7, -42.15)], .03, 'steel') for s in (4.7, 5.3)]; [tube([(4.7, 5.6 + i * .33, -42.2), (5.3, 5.6 + i * .33, -42.2)], .018, 'steel') for i in range(12)]
for s in (1, -1): text('SOLENNE', s * (W(12, 4.1) + .03), 4.05, 12, 1.5, 'ink', 'left' if s > 0 else 'right', .02)
text('SOLENNE', 0, 4.3, -51.1, .7, 'ink', 'back', .02); text('AUCTION', 0, 7.85, -4.09, .32, 'inkgold', 'back', .01); text('LOBBY', 0, 7.85, -24.09, .32, 'inkgold', 'back', .01); text('CREW ONLY', 3.8, 7.6, 21.92, .2, 'inkgold', 'back', .01); text('CREW ONLY', 0, 3.98, -51.09, .16, 'red', 'back', .01); text('STRONGROOM', 0, 4.12, -4.09, .18, 'red', 'back', .01)
save('cruise_ship')
