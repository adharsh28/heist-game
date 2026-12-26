# Builds the speedboat, the jet ski and the police boat. y = 0 is the water line.
# Run with Blender's Python: pip install bpy, then python tools/vehicles/build_boats.py [names...]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
def setup(paint):
    clear()
    for a in (('black', '#141618', .55, .2), ('trim', '#1b1d1f', .75, .1), ('steel', '#b3b8bc', .25, .95), ('dark', '#0b0c0d', .8, .1), ('rubber', '#1a1c1e', .8), ('seat', '#d9d2c2', .8), ('seat2', '#23262a', .8), ('white', '#ecebe6', .3, .05), ('teak', '#8a5f38', .7), ('Stripe', '#123a8c', .45, .2), ('Paint', '#0c2c4c', .25, .3)): mat(*a)
    MAT['Paint'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*paint, 1)
    mat('glass', '#0d1a20', .05, .1, alpha=.45); mat('head', '#ffffff', .2, 0, '#fff1d6', 6); mat('tail', '#7a0f0a', .3, 0, '#ff2010', 4); mat('green', '#0a5a20', .3, 0, '#20ff60', 4); mat('LightRed', '#7a0f0a', .3, 0, '#ff2010', 5); mat('LightBlue', '#0a1a7a', .3, 0, '#2050ff', 5)
def hull(secs, m, deck=.0, smooth=35):  # secs: (z, half width, keel depth, chine height, gunwale height)
    return loft([(z, [(-w, h), (-w * .985, h - .10), (-w * .86, c), (-w * .42, (c + k) / 2 - .02), (0, k), (w * .42, (c + k) / 2 - .02), (w * .86, c), (w * .985, h - .10), (w, h), (w * .5, h + deck), (0, h + deck * 1.3), (-w * .5, h + deck)]) for z, w, k, c, h in secs], m, smooth=smooth)
def band(secs, y0, y1, m, out=.012, n='bd'):  # a painted strip along the hull
    for s in (-1, 1):
        me = bpy.data.meshes.new(n); v = []; f = []
        for z, w, k, c, h in secs: v += [B(s * (w * (1 - .13 * min(1, (h - y1) / max(.1, h - c))) + out), y1, z), B(s * (w * (1 - .13 * min(1, (h - y0) / max(.1, h - c))) + out), y0, z)]
        for i in range(len(secs) - 1): f.append((i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2))
        me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.01); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); add(n, me, m, 40)
def chair(x, y, z, m='seat', w=.24, back=.5): box(x - w, x + w, y - .14, y, z - .24, z + .24, m, .05); box(x - w, x + w, y - .04, y + back, z - .34, z - .22, m, .05)
def helm(x, y, z): n = 18; tube([(x + math.cos(i / n * 6.2832) * .17, y + math.sin(i / n * 6.2832) * .15, z - math.sin(i / n * 6.2832) * .07) for i in range(n + 1)], .015, 'black'); cyl(x, y - .04, z + .08, .02, .2, 'z', 'steel')
def speedboat():
    setup((.02, .09, .22)); S = [(-3.30, 1.10, -.34, .02, .72), (-2.2, 1.18, -.38, .03, .74), (-.6, 1.21, -.40, .05, .78), (.9, 1.16, -.38, .10, .84), (2.1, .92, -.28, .20, .92), (3.0, .56, -.08, .38, .99), (3.6, .22, .24, .62, 1.05), (3.86, .05, .62, .82, 1.08)]
    o = hull(S, 'Paint', .05); cut(o, box(-.92, .92, .22, 1.6, -2.5, .95, 'dark')); box(-.92, .92, .20, .25, -2.5, .95, 'teak'); band(S[:-1], .56, .66, 'white'); band(S[:-1], .50, .54, 'white')
    d = loft([(.98, rrect(1.04, .80, .90, .04)), (1.9, rrect(.86, .84, .97, .05)), (2.8, rrect(.56, .92, 1.05, .05)), (3.45, rrect(.20, .98, 1.10, .05))], 'white', smooth=60)
    for s in (-1, 1): tube([(s * 1.20, .80, -3.2), (s * 1.24, .82, -.6), (s * 1.19, .88, .9), (s * .95, .96, 2.1), (s * .58, 1.03, 3.0), (s * .10, 1.12, 3.84)], .035, 'steel'); tube([(s * .82, 1.0, 1.7), (s * .82, 1.18, 1.8), (s * .5, 1.24, 2.9), (s * .12, 1.27, 3.5), (0, 1.27, 3.55)], .016, 'steel'); box(min(s * .92, s * 1.12), max(s * .92, s * 1.12), .72, .84, -2.6, .95, 'white', .03); box(min(s * .3, s * .7), max(s * .3, s * .7), 1.02, 1.06, 1.2, 1.7, 'glass', .02); cyl(s * .34, 1.10, 3.1, .04, .05, 'z', 'tail' if s > 0 else 'green')
        # outboard engines
    for s in (-1, 1): box(min(s * .18, s * .62), max(s * .18, s * .62), .52, 1.16, -3.86, -3.28, 'black', .10, seg=3); box(min(s * .30, s * .50), max(s * .30, s * .50), -.45, .55, -3.72, -3.44, 'trim', .04); cyl(s * .40, -.42, -3.78, .16, .03, 'z', 'steel', 'prop', 10); box(min(s * .22, s * .58), max(s * .22, s * .58), .98, 1.04, -3.87, -3.27, 'Paint', .01)
    quad = lambda b, t, m: globals()['q8'](b, t, m); quad([(1.0, .86, .78), (.98, .86, .70), (-.98, .86, .70), (-1.0, .86, .78)], [(.86, 1.28, .30), (.84, 1.28, .24), (-.84, 1.28, .24), (-.86, 1.28, .30)], 'glass')
    for s in (-1, 1): quad([(s * 1.02, .84, .78), (s * 1.02, .84, -.4), (s * .99, .84, -.4), (s * .99, .84, .78)], [(s * .88, 1.28, .30), (s * .96, 1.04, -.4), (s * .93, 1.04, -.4), (s * .85, 1.28, .30)], 'glass'); tube([(s * 1.01, .85, .79), (s * .87, 1.29, .30)], .018, 'steel')
    tube([(.87, 1.29, .30), (-.87, 1.29, .30)], .016, 'steel'); box(-.92, .92, .55, .86, .42, .95, 'white', .05); box(-.70, -.14, .84, .96, .38, .62, 'black', .03); helm(-.42, .92, .30); chair(-.42, .62, -.12); chair(.42, .62, -.12); box(-.86, .86, .24, .62, -2.42, -1.86, 'seat', .06); box(-.86, .86, .6, 1.0, -2.50, -2.36, 'seat', .06); box(-1.02, 1.02, .70, .80, -3.24, -2.52, 'teak', .02); box(-.80, .80, .78, .88, -3.0, -2.56, 'seat', .04); cyl(0, 1.0, -2.9, .012, .5, 'y', 'steel'); cyl(0, 1.26, -2.9, .035, .05, 'y', 'head')
    save_car('speedboat')
def jetski():
    setup((.60, .07, .02)); S = [(-1.45, .46, -.16, .06, .38), (-.8, .54, -.20, .06, .40), (.0, .56, -.22, .08, .44), (.7, .48, -.18, .16, .52), (1.25, .28, -.02, .30, .62), (1.62, .06, .28, .48, .68)]
    hull(S, 'Paint', .04); band(S[:-1], .30, .36, 'white', .008); loft([(-1.3, rrect(.20, .38, .60, .05)), (-.9, rrect(.22, .38, .72, .06)), (.1, rrect(.23, .40, .74, .06)), (.35, rrect(.25, .42, .88, .07, .20)), (.75, rrect(.27, .46, .92, .08, .18)), (1.15, rrect(.22, .52, .78, .06, .15)), (1.42, rrect(.10, .58, .70, .04))], 'white', smooth=60)
    loft([(-1.28, rrect(.16, .60, .68, .03)), (-.85, rrect(.19, .70, .82, .05)), (-.3, rrect(.18, .70, .82, .05)), (.12, rrect(.15, .72, .80, .03))], 'seat2', smooth=60); [box(min(s * .28, s * .50), max(s * .28, s * .50), .42, .45, -1.1, .5, 'rubber', .01) for s in (-1, 1)]
    tube([(.36, 1.06, .36), (.14, 1.03, .48), (-.14, 1.03, .48), (-.36, 1.06, .36)], .018, 'black'); box(-.10, .10, .90, 1.06, .44, .58, 'black', .03); [tube([(s * .36, 1.06, .36), (s * .22, 1.045, .43)], .026, 'rubber') for s in (-1, 1)]; [box(min(s * .20, s * .30), max(s * .20, s * .30), .92, 1.0, .72, .78, 'black', .02) for s in (-1, 1)]; [box(min(s * .10, s * .22), max(s * .10, s * .22), .62, .70, 1.22, 1.3, 'head', .015) for s in (-1, 1)]; cyl(0, .10, -1.46, .11, .12, 'z', 'black'); box(-.12, .12, .60, .66, -1.36, -1.3, 'tail', .01); band(S[1:5], .16, .24, 'black', .008)
    save_car('jetski')
def police():
    setup((.86, .87, .86)); S = [(-4.4, 1.40, -.42, .02, .80), (-2.8, 1.48, -.46, .03, .82), (-.6, 1.50, -.48, .06, .88), (1.5, 1.42, -.44, .14, 1.0), (3.0, 1.06, -.26, .30, 1.14), (4.1, .58, .06, .58, 1.26), (4.8, .08, .60, .92, 1.34)]
    o = hull(S, 'Paint', .05); cut(o, box(-1.15, 1.15, .30, 1.8, -3.9, -1.35, 'dark')); box(-1.15, 1.15, .28, .34, -3.9, -1.35, 'trim'); band(S[:-1], .40, .60, 'Stripe')
    for s in (-1, 1): tube([(s * 1.44, .84, -4.35), (s * 1.53, .86, -2.8), (s * 1.55, .92, -.6), (s * 1.47, 1.04, 1.5), (s * 1.11, 1.18, 3.0), (s * .62, 1.30, 4.1), (s * .10, 1.38, 4.8)], .10, 'black'); tube([(s * 1.30, 1.0, 1.4), (s * 1.28, 1.55, 1.6), (s * .95, 1.70, 3.0), (s * .5, 1.80, 4.1), (0, 1.84, 4.6)], .022, 'steel'); text('POLICE', s * 1.40, .77, -1.8, .30, 'Stripe', 'left' if s > 0 else 'right', .01); cyl(s * .5, 1.36, 4.0, .05, .05, 'z', 'tail' if s > 0 else 'green'); box(min(s * .4, s * .95), max(s * .4, s * .95), .55, 1.30, -4.95, -4.30, 'black', .10, seg=3); box(min(s * .56, s * .80), max(s * .56, s * .80), -.5, .6, -4.8, -4.5, 'trim', .04)
    q8([(1.12, .92, 1.5), (1.12, .92, -1.30), (-1.12, .92, -1.30), (-1.12, .92, 1.5)], [(.94, 2.28, .80), (.96, 2.28, -1.20), (-.96, 2.28, -1.20), (-.94, 2.28, .80)], 'glass'); box(-1.14, 1.14, .90, 1.48, -1.30, .95, 'Paint', .04); box(-1.10, 1.10, .92, 1.30, .9, 1.52, 'Paint', .04); box(-1.10, 1.10, 2.26, 2.38, -1.45, 1.0, 'Paint', .05, seg=3); box(-1.16, 1.16, 1.10, 1.24, -1.32, .97, 'Stripe')
    for s in (-1, 1): tube([(s * 1.10, 1.30, 1.50), (s * .95, 2.28, .80)], .035, 'Paint'); [box(min(s * .98, s * 1.10), max(s * .98, s * 1.10), 1.46, 2.3, z, z + .08, 'Paint', .01) for z in (-1.28, -.2)]
    box(-.62, .62, 2.40, 2.44, -.12, .14, 'black', .015); box(.08, .60, 2.44, 2.54, -.09, .11, 'LightBlue', .03); box(-.60, -.08, 2.44, 2.54, -.09, .11, 'LightRed', .03); tube([(-.6, 2.36, -1.2), (-.6, 3.1, -1.35), (.6, 3.1, -1.35), (.6, 2.36, -1.2)], .03, 'steel'); box(-.42, .42, 3.12, 3.24, -1.42, -1.28, 'white', .03); cyl(.5, 3.5, -1.35, .012, .8, 'y', 'steel'); cyl(0, 2.52, .75, .12, .16, 'z', 'black', seg=18); cyl(0, 2.52, .84, .10, .02, 'z', 'head', seg=18)
    chair(-.45, .98, -.25, 'seat2'); chair(.45, .98, -.25, 'seat2'); box(-.98, .98, 1.10, 1.34, .45, .95, 'black', .04); helm(-.45, 1.36, .30); [box(min(s * .5, s * 1.1), max(s * .5, s * 1.1), .34, .72, -3.6, -2.2, 'seat2', .04) for s in (-1, 1)]; loft([(1.55, rrect(1.05, .98, 1.10, .04)), (3.0, rrect(.80, 1.12, 1.24, .05)), (4.2, rrect(.36, 1.26, 1.36, .04))], 'white', smooth=60)
    save_car('police_boat')
def q8(b, t, m):
    me = bpy.data.meshes.new('q'); v = [B(*p) for p in b + t]; me.from_pydata(v, [], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return add('q', me, m, 30)
ALL = {'speedboat': speedboat, 'jetski': jetski, 'police': police}
if __name__ == '__main__':
    for k in sys.argv[1:] or ALL: ALL[k]()
