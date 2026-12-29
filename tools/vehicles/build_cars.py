# Builds the cars of the city: hatchback, saloon, estate, SUV, van, pickup, taxi and the police versions, each as one smooth body (see skin.py).
# Run with Blender's Python: pip install bpy, then python tools/vehicles/build_cars.py [names...]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
from skin import *
def setup():
    clear()
    for a in (('Paint', '#8a8f94', .30, .45), ('black', '#101214', .35, .1), ('trim', '#1a1c1e', .72, .05), ('gap', '#050606', .9), ('steel', '#a9aeb2', .26, .92), ('chrome', '#d9dcde', .10, 1), ('dark', '#0a0b0c', .85, .05), ('rubber', '#0d0e0e', .92), ('seat', '#2b2e32', .92), ('brake', '#4b4e52', .5, .8), ('lampbase', '#0c0e10', .08, .3), ('white', '#e8e8e4', .5), ('cargo', '#d8d6cc', .55, .3)): mat(*a)
    mat('glass', '#0d1519', .05, .1, alpha=.55); mat('head', '#ffffff', .2, 0, '#fff1d6', 6); mat('tail', '#8a100a', .2, 0, '#ff1808', 1.6); mat('amber', '#c9660a', .3, 0, '#ff8a10', .35); mat('lens', '#5a0d0a', .12, .1)
def disc(k, x, y, z, r, w, spokes=5, rim=.70, style=0):  # a wheel: a tyre with a round shoulder, a deep rim, twin spokes, brake disc
    name = ('wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr')[k]; a = empty(name, x, y, z); s = empty('spin_%d' % k, 0, 0, 0, a); e = 1 if x > 0 else -1; N = 40; q = r * rim
    def turn(P, m, n='t', sm=50):
        me = bpy.data.meshes.new(n); L = len(P); v = [B(e * px, math.cos(t) * pr, math.sin(t) * pr) for i in range(N) for px, pr in P for t in (i / N * 2 * math.pi,)]; f = [(i * L + j, i * L + j + 1, ((i + 1) % N) * L + j + 1, ((i + 1) % N) * L + j) for i in range(N) for j in range(L - 1)]; me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); 
        if sum((f.normal.dot(Vector((0, f.calc_center_median().y, f.calc_center_median().z)).normalized()) * f.calc_area() if m == 'rubber' else 0) for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free(); return add(n, me, m, sm, parent=s)
    turn([(-w, q * .97), (-w * 1.04, r * .86), (-w * .92, r * .965), (-w * .7, r), (w * .7, r), (w * .92, r * .965), (w * 1.05, r * .86), (w * 1.0, q * 1.02), (w * .86, q * .99)], 'rubber')
    turn([(w * .88, q * 1.01), (w * .94, q * .985), (w * .82, q * .93), (w * .1, q * .88), (-w * .8, q * .88)], 'steel', 'rim'); turn([(w * .02, q * .88), (w * .02, .02)], 'dark', 'back')
    turn([(w * .10, q * .74), (w * .10, q * .30)], 'gap' if style == 2 else 'brake', 'brake', 30)
    for i in range(spokes):
        for t in ((-.16, .16) if style == 0 else (0,)):
            wd = q * (.055 if style == 0 else .12); b = [(q * .14, -wd * 1.2, .62), (q * .14, wd * 1.2, .62), (q * .97, wd * .85, .86), (q * .97, -wd * .85, .86)]; me = bpy.data.meshes.new('sp'); v = []
            for back in (0, 1):
                for rr, off, dx in b: an = i / spokes * 2 * math.pi + t * (rr / q) ** .5 ; v.append(B(e * (w * dx - back * w * .22), math.cos(an) * rr - math.sin(an) * off, math.sin(an) * rr + math.cos(an) * off))
            me.from_pydata(v, [], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 3, 7, 4), (1, 5, 6, 2), (0, 4, 5, 1), (2, 6, 7, 3)]); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); add('sp', me, 'steel', 30, q * .012, 1, s)
    cyl(e * w * .60, 0, 0, q * .17, w * .16, 'x', 'steel', 'hub', 18, q * .13, s, bevel=.004)
    return a
def cabin(d):  # seats, dashboard, steering wheel, mirror inside
    for x, y, z in d['seats']:
        box(x - .235, x + .235, y - .14, y - .01, z - .22, z + .27, 'seat', .05, seg=3); b = box(x - .225, x + .225, y - .05, y + .56, z - .36, z - .23, 'seat', .06, seg=3); box(x - .12, x + .12, y + .58, y + .76, z - .37, z - .28, 'seat', .035, seg=3); [tube([(x + e * .05, y + .5, z - .32), (x + e * .05, y + .62, z - .32)], .008, 'steel') for e in (-1, 1)]
    for x0, x1, y, z in d.get('bench', []): box(x0, x1, y - .14, y - .01, z - .20, z + .25, 'seat', .05, seg=3); box(x0, x1, y - .05, y + .50, z - .33, z - .20, 'seat', .06, seg=3)
    x, y, z, w = d['dash']; box(-w, w, y - .30, y, z - .05, z + .42, 'trim', .06, seg=3); box(-w * .3, w * .3, y - .06, y + .10, z - .02, z + .02, 'black', .01); n = 22; box(x - .16, x + .16, y, y + .07, z - .02, z + .10, 'trim', .03)
    tube([(x + math.cos(i / n * 6.2832) * .175, y + .02 + math.sin(i / n * 6.2832) * .165, z - .20 - math.sin(i / n * 6.2832) * .07) for i in range(n + 1)], .013, 'black'); cyl(x, y - .02, z - .12, .022, .22, 'z', 'black'); box(x - .05, x + .05, y - .02, y + .06, z - .215, z - .18, 'black', .015); q = d['sections'][4]['zt'] - .02; box(-.11, .11, d['roof'](q) - .19, d['roof'](q) - .13, q - .02, q + .01, 'black', .01)
def wells(o, sk, d, lip='Paint'):  # round openings for the wheels, with a soft edge, and dark arches behind them
    src = o.copy(); src.data = o.data.copy(); bpy.context.collection.objects.link(src); R = d['r'] * d.get('arch', 1.17)
    for z in d['axles']:
        c = cyl(0, d['r'] * .98, z, R, 3, 'x', 'dark', 'cc', 56); cut(o, c)
    # everything below the sill between front and back is open; the floor closes it
    smooth_normals(o, src); bpy.data.objects.remove(src)
    for z in d['axles']:
        for e in (1, -1):
            y0 = d['low'](z) + .012; m = math.asin(max(-1, min(.9, (y0 - d['r'] * .98) / R))); A = [m + (math.pi - 2 * m) * i / 24 for i in range(25)]; w = d['wide'](z); P = []; F = []
            for a in A:
                p = (0, d['r'] * .98 + math.sin(a) * R, z + math.cos(a) * R); h = sk.ray((e * .5, p[1], p[2]), (-e, 0, 0)); x = h[0][0] if h else e * w * .97
                for dx, k in ((.002, .995), (.006, 1.045), (-.004, 1.075)): k = k if math.sin(a) > -.1 or k < 1 else 1 + (k - 1) * .3; q = (0, d['r'] * .98 + math.sin(a) * R * k, z + math.cos(a) * R * k); g = sk.ray((e * .5, q[1], q[2]), (-e, 0, 0)); P.append(((g[0][0] if g else x) + e * dx, q[1], q[2]))
                P.append((x - e * .34, p[1], p[2]))
            n = 4
            for i in range(len(A) - 1): F += [(i * n, (i + 1) * n, (i + 1) * n + 1, i * n + 1), (i * n + 1, (i + 1) * n + 1, (i + 1) * n + 2, i * n + 2)]
            me = bpy.data.meshes.new('lip'); me.from_pydata([B(*p) for p in P], [], F); bm = bmesh.new(); bm.from_mesh(me); [bmesh.ops.reverse_faces(bm, faces=[f]) for f in bm.faces if f.normal.x * e < 0]; bm.to_mesh(me); bm.free(); add('lip', me, lip, 60)
            me = bpy.data.meshes.new('well'); me.from_pydata([B(*p) for p in P], [], [(i * n, i * n + 3, (i + 1) * n + 3, (i + 1) * n) for i in range(len(A) - 1)]); bm = bmesh.new(); bm.from_mesh(me); C = Vector((0, -z, d['r'])); [bmesh.ops.reverse_faces(bm, faces=[f]) for f in bm.faces if f.normal.dot(Vector((0, C.y - f.calc_center_median().y, C.z - f.calc_center_median().z))) < 0]; bm.to_mesh(me); bm.free(); add('well', me, 'dark', 60)
def shell(sk, d):  # the inside of the body, so that nobody looks through it
    o = sk.mesh(1, seal=0, name='in'); me = o.data; bm = bmesh.new(); bm.from_mesh(me); a, b = d['in']; bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in (1, 2, 3) or not a < -f.calc_center_median().y < b or f.calc_center_median().z < d['floor']], context='FACES')
    for v in bm.verts: v.co -= v.normal * .022
    bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); me.materials.clear(); me.materials.append(MAT['trim']); me.polygons.foreach_set('material_index', [0] * len(me.polygons)); objs.append(o); w = d['wide'](0) * .93; box(-w, w, d['floor'] - .16, d['floor'] - .12, a, b, 'dark')
def split(o):  # one object for every material
    me = o.data
    for i, m in enumerate(list(me.materials)):
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index != i], context='FACES')
        if bm.faces: n = bpy.data.meshes.new('sk'); bm.to_mesh(n); n.materials.clear(); n.materials.append(m); n.polygons.foreach_set('material_index', [0] * len(n.polygons)); q = bpy.data.objects.new('sk_' + m.name, n); bpy.context.collection.objects.link(q); q['keep'] = 1
        bm.free()
    bpy.data.objects.remove(o)
def mirrors(d):
    x, y, z = d['mirror']
    for e in (1, -1):
        me = bpy.data.meshes.new('mr'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=1); bmesh.ops.scale(bm, verts=bm.verts, vec=(.115, .075, .075)); bmesh.ops.translate(bm, verts=bm.verts, vec=B(e * (x + .135), y + .055, z)); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=B(0, 0, z - .035), plane_no=B(0, 0, -1), clear_outer=True); bm.to_mesh(me); bm.free(); add('mr', me, 'Paint', 50); box(min(e * (x + .055), e * (x + .215)), max(e * (x + .055), e * (x + .215)), y + .012, y + .098, z - .038, z - .032, 'chrome')
        tube([(e * (x - .04), y + .01, z + .03), (e * (x + .07), y + .03, z + .01)], .017, 'black')
def plate(sk, y, e, m='white'): patch(sk, [(-.26, y), (.26, y), (.26, y + .11), (-.26, y + .11)], (0, 0, -e), m, .012, 6, 2); patch(sk, [(-.275, y - .012), (.275, y - .012), (.275, y + .122), (-.275, y + .122)], (0, 0, -e), 'trim', .008, 6, 2)
def way(e, f, A):  # looking at a corner of the car: the direction
    A = math.radians(A); return (-e * math.sin(A), 0, -f * math.cos(A))
def quadr(sk, e, f, A, c, m, lift, n=10, k=5, bow=(0, 0, 0, 0)): q = sk.d['sections']; return patch(sk, c, way(e, f, A), m, lift, n, k, bow, axis=((e, 0, 0), (0, 1, 0)), base=(0, 0, q[0]['z'] + .05 if f > 0 else q[-1]['z'] - .03))
def shrink(c, u0, u1, v0, v1):  # a part of a four-cornered shape
    g = lambda u, v: tuple(c[0][i] * (1 - u) * (1 - v) + c[1][i] * u * (1 - v) + c[2][i] * u * v + c[3][i] * (1 - u) * v for i in (0, 1)); return [g(u0, v0), g(u1, v0), g(u1, v1), g(u0, v1)]
def grown(c, t): a = [sum(p[i] for p in c) / 4 for i in (0, 1)]; return [(p[0] + math.copysign(t, p[0] - a[0]), p[1] + math.copysign(t, p[1] - a[1])) for p in c]
def face(sk, d):  # everything on the nose
    F = d['front']; c = F['lamp']; A = F.get('turn', 32)
    for e in (1, -1):
        b = F.get('bow', (0, 0, 0, 0)); quadr(sk, e, 1, A, grown(c, .006), 'gap', .0014, 12, 5, b); quadr(sk, e, 1, A, c, 'lampbase', .0035, 12, 5, b)
        st = F.get('style', 0)
        if st == 0: quadr(sk, e, 1, A, shrink(c, .06, .94, .80, .93), 'head', .007, 12, 1, (0, 0, b[2], 0)); quadr(sk, e, 1, A, shrink(c, .12, .42, .18, .66), 'head', .008, 6, 4, (.018, .012, .018, .012)); quadr(sk, e, 1, A, shrink(c, .52, .78, .20, .64), 'steel', .007, 6, 4, (.014, .01, .014, .01)); quadr(sk, e, 1, A, shrink(c, .84, .97, .16, .66), 'amber', .007, 3, 3)
        elif st == 1: quadr(sk, e, 1, A, shrink(c, .05, .95, .08, .24), 'head', .007, 12, 1); quadr(sk, e, 1, A, shrink(c, .05, .15, .08, .9), 'head', .007, 1, 5); [quadr(sk, e, 1, A, shrink(c, u, u + .22, .36, .84), 'head' if u < .5 else 'steel', .008, 5, 4, (.012, .008, .012, .008)) for u in (.24, .54)]
        else: quadr(sk, e, 1, A, shrink(c, .08, .62, .12, .88), 'head', .008, 8, 5, (.02, .02, .02, .02)); quadr(sk, e, 1, A, shrink(c, .70, .95, .10, .90), 'amber', .007, 4, 4)
        if 'fog' in F: q = F['fog']; quadr(sk, e, 1, A, grown(q, .02), 'trim', .003, 6, 4); quadr(sk, e, 1, A, q, 'head' if F.get('foglit') else 'steel', .008, 6, 4, (.01, .01, .01, .01))
        if 'vent' in F: quadr(sk, e, 1, A, F['vent'], 'gap', .003, 6, 5)
    g = F['grille']; w0, w1, y0, y1 = g; Z = (0, 0, -1); G = [(-w0, y0), (w0, y0), (w1, y1), (-w1, y1)]; bw = F.get('gbow', (0, 0, 0, 0))
    patch(sk, grown(G, .012), Z, F.get('frame', 'chrome'), .003, 16, 5, bw); patch(sk, G, Z, 'gap', .005, 16, 5, bw); n = F.get('slats', 4)
    for i in range(n): v = (i + .5) / n; patch(sk, shrink(G, .015, .985, v - .13 / n * 1.6, v + .13 / n * 1.6), Z, F.get('slat', 'black'), .010, 14, 1, (bw[0] * (1 - v) - bw[2] * v, 0, bw[2] * v - bw[0] * (1 - v), 0))
    if F.get('badge', 1): y = F.get('badgey', (y0 + y1) / 2); patch(sk, [(-.045, y - .045), (.045, y - .045), (.045, y + .045), (-.045, y + .045)], Z, 'chrome', .016, 5, 5, (.018, .018, .018, .018))
    l = F['low']; L = [(-l[0], l[2]), (l[0], l[2]), (l[1], l[3]), (-l[1], l[3])]; patch(sk, L, Z, 'gap', .003, 16, 4); [patch(sk, shrink(L, .01, .99, v - .05, v + .05), Z, 'trim', .009, 12, 1) for v in (.3, .7)]
    if 'chin' in F: a, b = F['chin']; patch(sk, [(-l[0] - .16, a), (l[0] + .16, a), (l[0] + .16, b), (-l[0] - .16, b)], Z, F.get('chinm', 'trim'), .008, 18, 2)
    plate(sk, F['plate'], 1); w = F.get('seamw', .56); y = F.get('seam'); 
    if y: patch(sk, [(-w, y), (w, y), (w, y + .007), (-w, y + .007)], Z, 'gap', .0015, 18, 1, F.get('sbow', (0, 0, 0, 0)))
def stern(sk, d):  # everything on the tail
    T = d['back']; c = T['lamp']; A = T.get('turn', 30); Z = (0, 0, 1)
    for e in (1, -1):
        b = T.get('bow', (0, 0, 0, 0)); quadr(sk, e, -1, A, grown(c, .006), 'gap', .0014, 12, 6, b); quadr(sk, e, -1, A, c, 'lens', .0035, 12, 6, b); st = T.get('style', 0)
        if st == 0: quadr(sk, e, -1, A, shrink(c, .06, .94, .70, .90), 'tail', .007, 10, 1); quadr(sk, e, -1, A, shrink(c, .74, .92, .12, .66), 'tail', .007, 2, 4); quadr(sk, e, -1, A, shrink(c, .10, .40, .14, .54), 'white', .007, 4, 3); quadr(sk, e, -1, A, shrink(c, .44, .70, .14, .54), 'amber', .007, 3, 3)
        else: quadr(sk, e, -1, A, shrink(c, .10, .90, .62, .94), 'tail', .007, 6, 4, (.008, .008, .008, .008)); quadr(sk, e, -1, A, shrink(c, .10, .90, .34, .56), 'amber', .007, 6, 3); quadr(sk, e, -1, A, shrink(c, .10, .90, .06, .28), 'white', .007, 6, 3)
        if 'reflector' in T: quadr(sk, e, -1, A, T['reflector'], 'lens', .006, 5, 1)
    if 'bar' in T: w, y0, y1 = T['bar']; patch(sk, [(-w, y0), (w, y0), (w, y1), (-w, y1)], Z, T.get('barm', 'chrome'), .006, 16, 1)
    if 'door' in T:  # the gap around the tailgate or boot lid
        w0, w1, y0, y1 = T['door']; t = .007; C = [(-w0, y0), (w0, y0), (w1, y1), (-w1, y1)]; patch(sk, [(-w0, y0), (w0, y0), (w0, y0 + t), (-w0, y0 + t)], Z, 'gap', .0015, 16, 1); [patch(sk, [(e * w0 - t / 2, y0), (e * w0 + t / 2, y0), (e * w1 + t / 2, y1), (e * w1 - t / 2, y1)], Z, 'gap', .0015, 1, 10) for e in (1, -1)]
    l = T['low']; patch(sk, [(-l[0], l[2]), (l[0], l[2]), (l[1], l[3]), (-l[1], l[3])], Z, 'trim', .005, 18, 3); plate(sk, T['plate'], -1); y = T['plate'] + .135; patch(sk, [(-.19, y), (.19, y), (.19, y + .028), (-.19, y + .028)], Z, T.get('handle', 'chrome'), .014, 8, 1); patch(sk, [(-.04, y + .06), (.04, y + .06), (.04, y + .14), (-.04, y + .14)], Z, 'chrome', .008, 4, 4, (.016, .016, .016, .016)) if T.get('badge', 1) else 0
    if 'pipe' in T: x, y, z = T['pipe']; [cyl(e * x, y, z, .032, .16, 'z', 'steel', 'pipe', 14) for e in T.get('pipes', (1,))]
def sides(sk, d):  # sills, wipers, aerial, petrol flap
    zf, zr = d['axles']; R = d['r'] * d.get('arch', 1.17) + .03
    for e in (1, -1):
        y0 = d['low'](0) + .005; hs = d.get('sill', .075); X = ((0, 0, 1), (0, 1, 0)); patch(sk, [(zr + R, y0), (zf - R, y0), (zf - R, y0 + hs), (zr + R, y0 + hs)], (-e, 0, 0), 'trim', .006, 14, 2, axis=X)
        if d.get('strip'): y0, y1 = d['strip']; patch(sk, [(zr + R, y0), (zf - R, y0), (zf - R, y1), (zr + R, y1)], (-e, 0, 0), d.get('stripm', 'trim'), .010, 16, 2, axis=X)
    z = d.get('flap')
    if z: x = d['wide'](z); [patch(sk, [(z - .08 + a, y), (z - .08 + b, y), (z - .08 + b, y + h), (z - .08 + a, y + h)], (-1, 0, 0), 'gap', .0015, 3, 2, axis=((0, 0, 1), (0, 1, 0))) for a, b, y, h in ((0, .16, d['flapy'], .005), (0, .16, d['flapy'] + .16, .005), (0, .005, d['flapy'], .165), (.155, .16, d['flapy'], .165))]
    for x0, x1, y0, y1 in d.get('wipers', []):  # they lie on the windscreen
        l = [];
        for i in range(9): t = i / 8; h = sk.ray((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 1.2), (0, 0, -1)); l += [tuple(Vector(h[0]) + Vector(h[1]) * .014)] if h else []
        if len(l) > 2: tube(l, .0065, 'black', seg=6)
    if 'aerial' in d: x, z = d['aerial']; h = sk.ray((x, 2, z), (0, -1, 0)); y = h[0][1]; me = loft([(z + .06, rrect(.012, y - .01, y + .012, .005)), (z - .04, rrect(.02, y - .01, y + .05, .008)), (z - .09, rrect(.012, y - .01, y + .05, .005))], 'Paint', smooth=60)
def common(name, d, sk, w=.105, spokes=5, rim=.70, style=0, lip='Paint'):
    o = sk.o; wells(o, sk, d, lip); split(o); gaps(sk); face(sk, d); stern(sk, d); sides(sk, d); mirrors(d); cabin(d); handles(sk, d['handles']); sk.tree = None; shell(sk, d)
    for k in range(4): z = d['axles'][k >> 1]; disc(k, (1 if k % 2 == 0 else -1) * (d['wide'](z) - w - .012), d['r'], z, d['r'], w, spokes, rim, style)
    n, t = d['sections'][0]['z'], d['sections'][-1]['z']; box(-.62, .62, d['low'](0) + .03, .34, t + .1, n - .1, 'dark'); [box(-.74, .74, .26, .36, d['axles'][1] + d['r'] * 1.2, d['axles'][0] - d['r'] * 1.2, 'dark')]
    save_car(name)
def handles(sk, l):
    for z, y in l:
        for e in (1, -1):
            h = sk.ray((e * .5, y, z), (-e, 0, 0)); x = h[0][0]; tube([(x + e * .002, y, z + .085), (x + e * .026, y + .004, z + .06), (x + e * .028, y + .004, z - .06), (x + e * .002, y, z - .085)], .011, 'Paint', seg=8); patch(sk, [(z - .06, y - .03), (z + .06, y - .03), (z + .06, y + .022), (z - .06, y + .022)], (-e, 0, 0), 'gap', .0015, 5, 3, axis=((0, 0, 1), (0, 1, 0)))
def hatchback(name='hatchback', col=(.10, .12, .14), after=None, second=()):
    setup(); paintcol(col); mat('yellow', '#e6a90c', .35, .1); W = .87
    d = dict(h=1.50, r=.32, axles=(1.22, -1.24), floor=.42, wide=curve([(1.92, .66), (1.70, .80), (1.40, .855), (.9, .868), (0, .87), (-1.1, .868), (-1.55, .845), (-1.80, .79), (-1.92, .70)]), low=curve([(1.9, .25), (1.5, .20), (0, .185), (-1.5, .21), (-1.9, .29)]),
        belt=curve([(1.92, .66), (1.72, .73), (1.35, .83), (.75, .915), (0, .945), (-1.0, .985), (-1.6, 1.0), (-1.9, .97)]), top=curve([(1.92, .68), (1.78, .78), (1.4, .90), (.95, .975), (.7, 1.0), (-1.7, 1.03), (-1.92, .99)]), roof=curve([(.35, 1.44), (0, 1.492), (-.5, 1.50), (-1.1, 1.468), (-1.55, 1.40), (-1.7, 1.36)]), roofw=curve([(.4, .56), (-.2, .585), (-.9, .575), (-1.7, .53)]), waist=.55, crease=.155)
    d['sections'] = [dict(z=1.70, kind='low'), dict(z=1.50, kind='low'), dict(z=1.22, kind='low'), dict(z=.84, kind='foot', zc=1.02), dict(z=.52, kind='cab', zt=.12, zg=.20, zm=.22), dict(z=-.10, kind='cab', zg=-.16, zt=-.16), dict(z=-.19, kind='cab', zg=-.25, zt=-.25), dict(z=-.84, kind='cab', zg=-.92, zt=-.95), dict(z=-1.22, kind='cab', zg=-1.20, zt=-1.28), dict(z=-1.52, kind='cab', zg=-1.40, zt=-1.56, zm=-1.60), dict(z=-1.70, kind='foot', zc=-1.80), dict(z=-1.79, kind='low')]
    d['glass'] = [('glass', 3, 4, 9, 12), ('glass', 4, 5, 6, 8), ('glass', 3, 4, 7, 8), ('black', 5, 6, 6, 8), ('glass', 6, 8, 6, 8), ('glass', 9, 10, 9, 12)]
    d['nose'] = dict(bulge=[.165, .205, .205, .175, .165, .155], creases=[(1, .35), (4, .25)], round=.6); d['tail'] = dict(bulge=[.10, .135, .125, .075, .07, .06], creases=[(2, .2)], round=.7)
    d['seams'] = [(4, 1, 7), (5, 1, 7), (7, 1, 7), (3, 6, 12)]; d['lines'] = [(6, 0, 3), (1, 4, 7)]; d['creases'] = [(4, 0, 11, .45), (6, 0, 11, .45), (1, 0, 11, .5), (9, 3, 10, .35)]
    d['mirror'] = (.78, .96, .60); d['seats'] = [(.38, .60, .02), (-.38, .60, .02)]; d['bench'] = [(-.58, .58, .60, -.80)]; d['dash'] = (.38, .94, .40, .72); d['handles'] = [(-.04, .80), (-.76, .82)]; d['in'] = (-1.7, .75); d['floor'] = .42
    d['front'] = dict(lamp=[(.42, .565), (.86, .60), (.98, .725), (.44, .660)], turn=42, bow=(0, 0, .012, 0), grille=(.36, .40, .555, .625), slats=2, frame='gap', low=(.44, .52, .27, .39), plate=.415, seam=.655, seamw=.50, fog=[(.60, .33), (.72, .335), (.72, .40), (.61, .39)], chin=(.225, .262))
    d['back'] = dict(lamp=[(.60, .70), (.96, .72), (.96, .92), (.62, .92)], turn=40, door=(.56, .60, .50, .95), low=(.60, .64, .25, .36), plate=.60, reflector=[(.62, .40), (.80, .40), (.80, .435), (.62, .435)], pipe=(.46, .235, -1.86))
    d['wipers'] = [(.62, .02, 1.035, 1.10), (.05, -.52, 1.03, 1.09)]; d['aerial'] = (0, -1.35); d['flap'] = -1.30; d['flapy'] = .74
    d['glass'] += second; sk = Skin(d); sk.mesh(2); after and after(sk, d); common(name, d, sk)
PILL = [(4, 0, 99, .45), (6, 0, 99, .45), (1, 0, 99, .5)]
def spec(d, **o):  # the usual creases, cut to the number of sections
    n = len(d['sections']) - 1; d['creases'] = [(j, a, min(b, n), k) for j, a, b, k in PILL + d.get('creases', [])]; d.setdefault('tail', dict(bulge=[.10, .135, .125, .075, .07, .06], creases=[(2, .2)], round=.7)); d.update(o); return d
def paintcol(c): MAT['Paint'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*c, 1)
def police(sk, d, text0, bar=1):  # blue band, letters, lamps on the roof
    mat('Stripe', '#123a8c', .45, .2); mat('LightRed', '#7a0f0a', .3, 0, '#ff2010', 5); mat('LightBlue', '#0a1a7a', .3, 0, '#2050ff', 5); paintcol((.84, .85, .84)); zf, zr = d['axles']; b = d['belt'](0); R = d['r'] * 1.25; X = ((0, 0, 1), (0, 1, 0))
    for e in (1, -1):
        patch(sk, [(zr + R, b - .37), (zf - R, b - .37), (zf - R, b - .19), (zr + R, b - .19)], (-e, 0, 0), 'Stripe', .0025, 18, 3, axis=X); h = sk.ray((e * .5, b - .28, text0), (-e, 0, 0)); text('POLICE', h[0][0] + e * .006, b - .28, text0, .17, 'white', 'left' if e > 0 else 'right', .002)
    if bar: z = bar if bar != 1 else -.05; h = d['roof'](z); box(-.58, .58, h + .008, h + .05, z - .10, z + .12, 'black', .02); box(.06, .57, h + .045, h + .13, z - .09, z + .11, 'LightBlue', .035, seg=3); box(-.57, -.06, h + .045, h + .13, z - .09, z + .11, 'LightRed', .035, seg=3); box(-.05, .05, h + .045, h + .115, z - .07, z + .09, 'white', .012)
def saloon(name='saloon', col=(.03, .05, .09), after=None):
    setup(); paintcol(col); W = .92
    d = spec(dict(h=1.46, r=.33, axles=(1.42, -1.38), floor=.42, wide=curve([(2.28, .70), (2.05, .83), (1.7, .895), (1.1, .917), (0, .92), (-1.2, .917), (-1.8, .89), (-2.12, .82), (-2.28, .73)]), low=curve([(2.28, .24), (1.8, .195), (0, .18), (-1.7, .20), (-2.28, .28)]),
        belt=curve([(2.28, .655), (2.05, .72), (1.6, .805), (1.0, .885), (0, .925), (-1.1, .955), (-1.8, .965), (-2.28, .935)]), top=curve([(2.28, .68), (2.1, .775), (1.7, .865), (1.2, .955), (.9, .98), (-1.45, 1.03), (-1.7, 1.045), (-2.15, 1.03), (-2.28, .985)]), roof=curve([(.4, 1.36), (.05, 1.435), (-.4, 1.46), (-.9, 1.435), (-1.3, 1.36)]), roofw=curve([(.4, .56), (-.3, .60), (-1.0, .575), (-1.4, .54)]), waist=.55, crease=.14,
        sections=[dict(z=2.06, kind='low'), dict(z=1.82, kind='low'), dict(z=1.42, kind='low'), dict(z=.96, kind='foot', zc=1.20), dict(z=.62, kind='cab', zt=.12, zg=.21, zm=.24), dict(z=-.08, kind='cab', zg=-.14, zt=-.14), dict(z=-.17, kind='cab', zg=-.23, zt=-.23), dict(z=-.88, kind='cab', zg=-.86, zt=-.84), dict(z=-1.14, kind='cab', zg=-.98, zt=-.98, zm=-1.02), dict(z=-1.46, kind='foot', zc=-1.68), dict(z=-1.84, kind='low'), dict(z=-2.12, kind='low')],
        glass=[('glass', 3, 4, 9, 12), ('glass', 3, 5, 7, 8), ('black', 5, 6, 7, 8), ('glass', 6, 7, 7, 8), ('glass', 8, 9, 9, 12)], creases=[(9, 3, 9, .35)],
        nose=dict(bulge=[.155, .20, .20, .165, .155, .15], creases=[(1, .35), (4, .3)], round=.62), tail=dict(bulge=[.10, .135, .13, .09, .09, .09], creases=[(2, .25), (4, .3)], round=.65),
        seams=[(4, 1, 7), (5, 1, 7), (7, 1, 7), (3, 6, 12), (9, 8, 12)], lines=[(6, 0, 3), (6, 9, 11), (1, 4, 7)], mirror=(.84, .93, .66), seats=[(.40, .50, .02), (-.40, .50, .02)], bench=[(-.62, .62, .50, -.90)], dash=(.40, .92, .52, .76), handles=[(-.02, .775), (-.78, .795)], sill=.07,
        front=dict(lamp=[(.50, .555), (.98, .605), (1.06, .715), (.52, .655)], turn=44, style=1, grille=(.40, .46, .44, .625), slats=5, frame='chrome', badgey=.575, low=(.50, .56, .255, .36), plate=.385, fog=[(.68, .30), (.86, .30), (.86, .36), (.70, .35)], chin=(.215, .245)),
        back=dict(lamp=[(.50, .72), (1.0, .74), (1.02, .885), (.50, .885)], turn=36, style=0, bar=(.44, .845, .87), door=(.60, .64, .60, .93), low=(.62, .66, .24, .345), plate=.655, reflector=[(.66, .40), (.84, .40), (.84, .43), (.66, .43)], pipe=(.50, .235, -2.22), pipes=(1, -1), badge=0), wipers=[(.64, .02, .985, 1.05), (.05, -.54, .98, 1.04)], aerial=(0, -.98), flap=-1.52, flapy=.70)); d['in'] = (-1.75, .95)
    sk = Skin(d); sk.mesh(2); after and after(sk, d); common(name, d, sk, .108, 5, .71)
def suv(name='escort_suv', col=(.006, .007, .008), after=None):
    setup(); paintcol(col)
    d = spec(dict(h=1.85, r=.40, axles=(1.45, -1.42), floor=.62, wide=curve([(2.35, .74), (2.12, .88), (1.8, .945), (1.2, .965), (0, .97), (-1.2, .965), (-1.85, .94), (-2.15, .87), (-2.35, .78)]), low=curve([(2.35, .40), (1.9, .34), (0, .315), (-1.9, .35), (-2.35, .43)]),
        belt=curve([(2.35, .92), (2.12, .99), (1.7, 1.055), (1.0, 1.115), (0, 1.145), (-1.4, 1.175), (-2.35, 1.15)]), top=curve([(2.35, .97), (2.2, 1.06), (1.8, 1.135), (1.2, 1.185), (.9, 1.19), (-1.9, 1.20), (-2.35, 1.17)]), roof=curve([(.6, 1.72), (.2, 1.80), (-.5, 1.815), (-1.4, 1.80), (-2.1, 1.755)]), roofw=curve([(.6, .63), (-.2, .665), (-1.4, .655), (-2.1, .61)]), waist=.5, crease=.17, w5=.965, w6=.925,
        sections=[dict(z=2.13, kind='low'), dict(z=1.88, kind='low'), dict(z=1.45, kind='low'), dict(z=.96, kind='foot', zc=1.16), dict(z=.72, kind='cab', zt=.36, zg=.43, zm=.46), dict(z=-.10, kind='cab', zg=-.14, zt=-.14), dict(z=-.20, kind='cab', zg=-.24, zt=-.24), dict(z=-.95, kind='cab', zg=-.97, zt=-.97), dict(z=-1.06, kind='cab', zg=-1.08, zt=-1.08), dict(z=-1.74, kind='cab', zg=-1.70, zt=-1.72), dict(z=-2.00, kind='cab', zg=-1.92, zt=-1.98, zm=-2.03), dict(z=-2.12, kind='foot', zc=-2.20), dict(z=-2.18, kind='low')],
        glass=[('glass', 3, 4, 9, 12), ('glass', 3, 5, 7, 8), ('black', 5, 6, 7, 8), ('glass', 6, 7, 7, 8), ('black', 7, 8, 7, 8), ('glass', 8, 9, 7, 8), ('glass', 10, 11, 9, 12)], creases=[(9, 3, 11, .4)],
        nose=dict(bulge=[.13, .17, .17, .155, .15, .14], creases=[(1, .4), (4, .35)], round=.6), tail=dict(bulge=[.13, .16, .12, .085, .08, .07], creases=[(1, .3)], round=.6),
        seams=[(4, 1, 7), (5, 1, 7), (7, 1, 7), (3, 6, 12)], lines=[(6, 0, 3), (1, 4, 7)], mirror=(.90, 1.17, .74), seats=[(.42, .72, .17), (-.42, .72, .17)], bench=[(-.66, .66, .72, -.78)], dash=(.42, 1.10, .66, .82), handles=[(-.04, .97), (-.86, .985)], sill=.12,
        strip=(.50, .56), front=dict(lamp=[(.54, .80), (1.02, .83), (1.08, .955), (.55, .92)], turn=42, style=0, grille=(.44, .47, .62, .90), slats=5, slat='chrome', frame='chrome', badgey=.77, low=(.56, .62, .43, .55), plate=.50, fog=[(.70, .50), (.88, .50), (.88, .58), (.72, .58)], chin=(.385, .42), chinm='steel'),
        back=dict(lamp=[(.70, .86), (1.04, .88), (1.02, 1.13), (.72, 1.13)], turn=42, style=1, bar=(.54, 1.075, 1.105), door=(.62, .66, .62, 1.12), low=(.72, .74, .40, .56), plate=.80, reflector=[(.70, .60), (.90, .60), (.90, .635), (.70, .635)], pipe=(.58, .41, -2.30), pipes=(1, -1)), wipers=[(.70, .02, 1.21, 1.28), (.05, -.60, 1.205, 1.27)], aerial=(0, -1.75), flap=-1.62, flapy=.86)); d['in'] = (-2.1, .95)
    sk = Skin(d); sk.mesh(2)
    for e in (1, -1): l = grab(sk, [(e * .60, .30 - i * .2) for i in range(11)], (0, -1, 0), ((1, 0, 0), (0, 0, 1)), .045); tube([(l[0][0], l[0][1] - .05, l[0][2] + .04)] + l + [(l[-1][0], l[-1][1] - .05, l[-1][2] - .04)], .016, 'black')
    after and after(sk, d); common(name, d, sk, .125, 6, .68, 1, 'trim')
def van(name='van', col=(.75, .76, .74), after=None):
    setup(); paintcol(col)
    d = spec(dict(h=2.08, r=.35, axles=(1.50, -1.34), floor=.56, wide=curve([(2.33, .74), (2.15, .86), (1.8, .92), (1.2, .945), (0, .95), (-1.6, .95), (-2.1, .925), (-2.33, .85)]), low=curve([(2.33, .29), (1.9, .245), (0, .23), (-1.9, .25), (-2.33, .32)]),
        belt=curve([(2.33, .80), (2.1, .92), (1.7, 1.035), (1.2, 1.09), (0, 1.12), (-2.33, 1.12)]), top=curve([(2.33, .84), (2.15, .98), (1.85, 1.10), (1.6, 1.165), (-2.33, 1.14)]), roof=curve([(1.0, 1.90), (.6, 2.0), (0, 2.045), (-1.4, 2.045), (-2.2, 2.01)]), roofw=curve([(1.0, .66), (.3, .71), (-1.4, .715), (-2.2, .69)]), waist=.5, crease=.18, w5=.975, w6=.945,
        sections=[dict(z=2.14, kind='low'), dict(z=1.96, kind='low'), dict(z=1.68, kind='low'), dict(z=1.36, kind='foot', zc=1.62), dict(z=1.12, kind='cab', zt=.66, zg=.75, zm=.80), dict(z=.36, kind='cab', zg=.32, zt=.32), dict(z=.24, kind='cab', zg=.20, zt=.20), dict(z=-.62, kind='cab', zg=-.62, zt=-.62), dict(z=-.76, kind='cab', zg=-.76, zt=-.76), dict(z=-1.40, kind='cab', zg=-1.40, zt=-1.40), dict(z=-2.02, kind='cab', zg=-2.0, zt=-2.0), dict(z=-2.16, kind='cab', zg=-2.12, zt=-2.13, zm=-2.17), dict(z=-2.20, kind='foot', zc=-2.25), dict(z=-2.22, kind='low')],
        glass=[('glass', 3, 4, 9, 12), ('glass', 3, 5, 7, 8), ('black', 5, 6, 7, 8), ('glass', 6, 7, 7, 8), ('black', 7, 8, 7, 8), ('glass', 8, 10, 7, 8), ('glass', 11, 12, 9, 12)], creases=[(9, 3, 12, .45)],
        nose=dict(bulge=[.14, .18, .18, .165, .16, .15], creases=[(1, .35)], round=.6), tail=dict(bulge=[.09, .11, .085, .07, .07, .06], creases=[(1, .3)], round=.45),
        seams=[(4, 1, 7), (5, 1, 7), (7, 1, 10), (3, 6, 12)], lines=[(6, 0, 3), (1, 4, 7)], mirror=(.89, 1.16, 1.12), seats=[(.42, .75, .67), (-.42, .75, .67)], bench=[(-.66, .66, .75, -.34)], dash=(.42, 1.12, 1.14, .82), handles=[(.40, .94), (.12, .94)], sill=.09,
        strip=(.44, .52), front=dict(lamp=[(.54, .64), (.98, .69), (1.06, .84), (.55, .76)], turn=42, style=2, grille=(.42, .46, .60, .74), slats=3, frame='gap', badgey=.67, low=(.56, .62, .32, .46), plate=.44, fog=[(.70, .38), (.86, .38), (.86, .46), (.72, .46)], chin=(.265, .30)),
        back=dict(lamp=[(.80, .72), (1.02, .72), (1.02, 1.08), (.80, 1.08)], turn=30, style=1, low=(.76, .78, .32, .44), plate=.66, reflector=[(.74, .48), (.90, .48), (.90, .51), (.74, .51)], pipe=(.50, .27, -2.26)), wipers=[(.68, .02, 1.20, 1.30), (.05, -.58, 1.19, 1.29)], aerial=(.3, .5))); d['in'] = (-2.15, 1.35)
    sk = Skin(d); sk.mesh(2); patch(sk, [(-.004, .45), (.004, .45), (.004, 1.98), (-.004, 1.98)], (0, 0, 1), 'gap', .002, 1, 14); after and after(sk, d); common(name, d, sk, .112, 6, .66, 1)
def pickup():
    setup(); paintcol((.35, .10, .03))
    d = spec(dict(h=1.80, r=.42, axles=(1.62, -1.62), floor=.62, wide=curve([(2.70, .76), (2.46, .90), (2.1, .955), (1.4, .97), (0, .97), (-2.2, .965), (-2.5, .95), (-2.70, .90)]), low=curve([(2.70, .42), (2.2, .36), (0, .34), (-2.2, .38), (-2.70, .46)]),
        belt=curve([(2.70, .92), (2.45, 1.0), (2.0, 1.065), (1.2, 1.115), (0, 1.135), (-2.70, 1.125)]), top=curve([(2.70, .97), (2.5, 1.08), (2.1, 1.155), (1.4, 1.20), (1.1, 1.205), (-.8, 1.15), (-2.70, 1.14)]), roof=curve([(.6, 1.68), (.2, 1.765), (-.3, 1.78), (-.8, 1.75)]), roofw=curve([(.6, .63), (0, .66), (-.8, .635)]), waist=.5, crease=.17, w5=.97, w6=.935,
        sections=[dict(z=2.48, kind='low'), dict(z=2.16, kind='low'), dict(z=1.62, kind='low'), dict(z=1.06, kind='foot', zc=1.26), dict(z=.84, kind='cab', zt=.44, zg=.52, zm=.55), dict(z=.03, kind='cab', zg=0, zt=0), dict(z=-.07, kind='cab', zg=-.10, zt=-.10), dict(z=-.62, kind='cab', zg=-.60, zt=-.60), dict(z=-.76, kind='cab', zg=-.70, zt=-.70, zm=-.72), dict(z=-.86, kind='foot', zc=-.88), dict(z=-.96, kind='low'), dict(z=-1.62, kind='low'), dict(z=-2.3, kind='low'), dict(z=-2.60, kind='low')],
        glass=[('glass', 3, 4, 9, 12), ('glass', 3, 5, 7, 8), ('black', 5, 6, 7, 8), ('glass', 6, 7, 7, 8), ('glass', 8, 9, 9, 12)], creases=[(9, 3, 10, .4), (7, 10, 13, .8)],
        nose=dict(bulge=[.14, .18, .18, .16, .155, .15], creases=[(1, .4), (4, .35)], round=.6), tail=dict(bulge=[.05, .06, .05, .04, .04, .03], creases=[(1, .3)], round=.4),
        seams=[(4, 1, 7), (5, 1, 7), (7, 1, 7), (3, 6, 12), (10, 1, 7)], lines=[(6, 0, 3), (1, 4, 7)], mirror=(.90, 1.16, .86), seats=[(.42, .80, .04), (-.42, .80, .04)], bench=[(-.62, .62, .80, -.44)], dash=(.42, 1.12, .78, .82), handles=[(.08, .985), (-.52, .99)], sill=.12,
        front=dict(lamp=[(.56, .82), (1.02, .84), (1.08, .97), (.57, .97)], turn=40, style=1, grille=(.48, .50, .66, .96), slats=4, slat='black', frame='black', badgey=.81, low=(.60, .66, .45, .58), plate=.53, fog=[(.72, .52), (.90, .52), (.90, .60), (.74, .60)], chin=(.40, .44), chinm='steel'),
        back=dict(lamp=[(.80, .74), (1.03, .74), (1.03, 1.08), (.80, 1.08)], turn=30, style=1, door=(.76, .76, .60, 1.13), low=(.80, .80, .44, .58), plate=.72, pipe=(.6, .44, -2.62), badge=0), wipers=[(.68, .02, 1.225, 1.30), (.05, -.60, 1.22, 1.29)], aerial=(.3, -.5), flap=-1.10, flapy=.86)); d['in'] = (-.95, 1.05)
    sk = Skin(d); o = sk.mesh(2)
    m = o.modifiers; c = box(-.78, .78, .70, 1.5, -2.54, -.97, 'dark'); src = o.copy(); src.data = o.data.copy(); bpy.context.collection.objects.link(src); cut(o, c); smooth_normals(o, src); bpy.data.objects.remove(src)
    box(-.78, .78, .66, .71, -2.56, -.95, 'trim'); [box(x - .025, x + .025, .71, .73, -2.52, -.98, 'black') for x in (-.6, -.36, -.12, .12, .36, .6)]; [box(min(e * .775, e * .80), max(e * .775, e * .80), .68, 1.115, -2.56, -.95, 'trim') for e in (1, -1)]; box(-.80, .80, .68, 1.13, -.975, -.95, 'trim'); box(-.80, .80, .68, 1.115, -2.565, -2.54, 'trim'); [box(min(e * .58, e * .79), max(e * .58, e * .79), .70, .92, -2.1, -1.14, 'trim', .04) for e in (1, -1)]
    [tube([(e * .85, 1.12, -1.0), (e * .85, 1.145, -1.1), (e * .85, 1.145, -2.45), (e * .85, 1.12, -2.55)], .03, 'black') for e in (1, -1)]; tube([(-.74, 1.13, -1.06), (-.72, 1.55, -1.02), (-.62, 1.86, -.98), (.62, 1.86, -.98), (.72, 1.55, -1.02), (.74, 1.13, -1.06)], .036, 'black')
    for x in (-.45, -.15, .15, .45): cyl(x, 1.93, -.96, .085, .09, 'z', 'black', seg=18); cyl(x, 1.93, -.912, .07, .012, 'z', 'head', seg=18)
    tube([(-.50, .52, 2.78), (-.50, .98, 2.74), (-.42, 1.06, 2.72), (.42, 1.06, 2.72), (.50, .98, 2.74), (.50, .52, 2.78)], .034, 'black'); box(-.36, .28, .72, 1.0, -2.2, -1.5, 'cargo', .02)
    common('pickup', d, sk, .14, 6, .60, 1, 'trim')
def cab():  # the tall black taxi of London
    setup(); paintcol((.004, .004, .005)); mat('sign', '#e8a020', .4, 0, '#ffb030', 3)
    d = spec(dict(h=1.80, r=.35, axles=(1.42, -1.38), floor=.50, wide=curve([(2.28, .62), (2.05, .80), (1.7, .885), (1.1, .915), (0, .92), (-1.2, .915), (-1.8, .885), (-2.12, .80), (-2.28, .70)]), low=curve([(2.28, .30), (1.8, .24), (0, .215), (-1.7, .24), (-2.28, .32)]),
        belt=curve([(2.28, .78), (2.05, .87), (1.6, .955), (1.0, 1.02), (0, 1.06), (-1.2, 1.075), (-1.9, 1.05), (-2.28, .99)]), top=curve([(2.28, .84), (2.1, .975), (1.7, 1.07), (1.25, 1.125), (.9, 1.14), (-1.7, 1.14), (-2.05, 1.11), (-2.28, 1.02)]), roof=curve([(.6, 1.67), (.25, 1.765), (-.3, 1.80), (-1.1, 1.775), (-1.6, 1.69)]), roofw=curve([(.6, .60), (-.2, .635), (-1.2, .615), (-1.6, .57)]), waist=.5, crease=.16,
        sections=[dict(z=2.06, kind='low'), dict(z=1.82, kind='low'), dict(z=1.42, kind='low'), dict(z=1.02, kind='foot', zc=1.22), dict(z=.78, kind='cab', zt=.42, zg=.49, zm=.52), dict(z=.10, kind='cab', zg=.06, zt=.06), dict(z=.0, kind='cab', zg=-.04, zt=-.04), dict(z=-.90, kind='cab', zg=-.92, zt=-.92), dict(z=-1.36, kind='cab', zg=-1.34, zt=-1.40), dict(z=-1.62, kind='cab', zg=-1.50, zt=-1.52, zm=-1.56), dict(z=-1.82, kind='foot', zc=-1.92), dict(z=-2.02, kind='low'), dict(z=-2.12, kind='low')],
        glass=[('glass', 3, 4, 9, 12), ('glass', 3, 5, 7, 8), ('black', 5, 6, 7, 8), ('glass', 6, 8, 7, 8), ('glass', 9, 10, 9, 12)], creases=[(9, 3, 11, .35)],
        nose=dict(bulge=[.15, .20, .20, .175, .17, .16], creases=[(1, .35)], round=.62), tail=dict(bulge=[.10, .14, .13, .10, .095, .09], creases=[(2, .2)], round=.65),
        seams=[(4, 1, 7), (5, 1, 7), (7, 1, 7), (3, 6, 12)], lines=[(6, 0, 3), (1, 4, 7)], mirror=(.83, 1.07, .82), seats=[(-.40, .62, .16)], bench=[(-.62, .62, .64, -1.10)], dash=(-.40, 1.05, .70, .76), handles=[(.13, .89), (-.10, .89)], sill=.08,
        front=dict(lamp=[(.50, .645), (.76, .655), (.77, .81), (.51, .80)], turn=26, style=2, grille=(.30, .33, .50, .82), slats=9, slat='chrome', frame='chrome', badge=0, low=(.46, .52, .31, .41), plate=.415, chin=(.275, .30)),
        back=dict(lamp=[(.66, .70), (.90, .70), (.90, .98), (.67, .98)], turn=36, style=1, door=(.56, .60, .52, 1.03), low=(.60, .64, .30, .40), plate=.66, pipe=(.48, .26, -2.22), badge=0), wipers=[(.62, .02, 1.165, 1.24), (.05, -.54, 1.16, 1.23)], flap=-1.62, flapy=.74)); d['in'] = (-1.95, 1.0)
    sk = Skin(d); sk.mesh(2); h = d['roof'](.2); box(-.24, .24, h - .01, h + .13, .14, .24, 'black', .03, seg=3); box(-.21, .21, h + .02, h + .115, .238, .246, 'sign'); text('TAXI', 0, h + .068, .252, .10, 'black', 'front', .002); common('cab', d, sk, .108, 8, .66, 1)
def taxi():  # the black and yellow taxi of Mumbai: a small car with a yellow roof and a carrier on it
    def extra(sk, d):
        for e in (1, -1): l = grab(sk, [(e * .46, .02 - k * .22) for k in range(6)], (0, -1, 0), ((1, 0, 0), (0, 0, 1)), .09); tube(l, .012, 'steel'); [tube([(l[k][0], l[k][1] - .10, l[k][2]), l[k]], .009, 'steel') for k in (0, 5)]
        [tube([(-.46, d['roof'](z) + .075, z), (.46, d['roof'](z) + .075, z)], .010, 'steel') for z in (.0, -.36, -.72, -1.08)]; box(-.15, .15, 1.50, 1.60, .10, .18, 'yellow', .02); text('TAXI', 0, 1.55, .186, .085, 'black', 'front', .002)
    hatchback('taxi', (.006, .006, .007), extra, [('yellow', 3, 10, 8, 12), ('yellow', 8, 10, 6, 8)])
class Flat:  # lets patch() lie on any object
    def __init__(s, o): s.o = o; s.tree = None
    ray = Skin.ray
def bus(name, col, H, decks, board):  # a city bus, 10.6 metres long
    setup(); paintcol(col); mat('board', '#120c04', .5, 0, '#ffb030', 0); mat('ledt', '#ffb030', .5, 0, '#ffb030', 4); mat('pane', '#0a1014', .06, .2); L = 5.3; W = 1.24; k = 4
    o = loft([(L, rrect(W * .90, .42, H - .16, .20, W * .86, k)), (L - .05, rrect(W * .97, .36, H - .06, .22, W * .93, k)), (L - .30, rrect(W, .32, H, .20, W * .955, k)), (-L + .22, rrect(W, .32, H, .20, W * .955, k)), (-L + .04, rrect(W * .975, .36, H - .04, .20, W * .93, k)), (-L, rrect(W * .93, .42, H - .10, .18, W * .90, k))], 'Paint', smooth=60)
    zf, zr = 2.75, -2.65; [cut(o, cyl(0, .48, z, .58, 4, 'x', 'dark', 'cc', 40)) for z in (zf, zr)]; box(-1.1, 1.1, .34, .9, zr + .62, zf - .62, 'dark'); sk = Flat(o); X = ((0, 0, 1), (0, 1, 0)); [box(-1.0, 1.0, .5, 1.1, z - .6, z + .6, 'dark') for z in (zf, zr)]
    for f in range(decks):
        y0, y1 = (1.36, 2.22) if f == 0 else (2.86, 3.62)
        for e in (1, -1):
            patch(sk, [(-L + .55, y0 - .03), (L - .32, y0 - .03), (L - .32, y1 + .03), (-L + .55, y1 + .03)], (-e, 0, 0), 'black', .004, 24, 4, axis=X); n = 7; a, b = -L + .60, L - .38
            for i in range(n): u, v = a + (b - a) * i / n + .03, a + (b - a) * (i + 1) / n - .03; patch(sk, [(u, y0), (v, y0), (v, y1), (u, y1)], (-e, 0, 0), 'pane', .010, 4, 4, axis=X)
        patch(sk, [(-1.06, y0 - .18 if f == 0 else y0 - .02), (1.06, y0 - .18 if f == 0 else y0 - .02), (1.02, y1 + .05), (-1.02, y1 + .05)], (0, 0, -1), 'pane', .010, 14, 6); patch(sk, [(-.95, y0 + .05), (.95, y0 + .05), (.95, y1), (-.95, y1)], (0, 0, 1), 'pane', .010, 10, 4) if f or decks == 1 else 0
    yb = 2.42 if decks == 2 else H - .52; patch(sk, [(-.80, yb), (.80, yb), (.80, yb + .30), (-.80, yb + .30)], (0, 0, -1), 'board', .012, 10, 2); h = sk.ray((0, yb + .15, 9), (0, 0, -1), 20); text(board, .0, yb + .15, h[0][2] + .016, .19, 'ledt', 'front', .002)
    side = -1 if decks == 2 else 1  # doors on the pavement side
    for z in ((L - 1.05,) if decks == 2 else (L - 1.05, -.1)):
        patch(sk, [(z - .55, .44), (z + .55, .44), (z + .55, 2.24), (z - .55, 2.24)], (-side, 0, 0), 'black', .013, 4, 8, axis=X); [patch(sk, [(z + a, .52), (z + a + .48, .52), (z + a + .48, 2.16), (z + a, 2.16)], (-side, 0, 0), 'pane', .018, 3, 8, axis=X) for a in (-.51, .03)]
    for e in (1, -1):
        for a, m in ((.50, 'head'), (.70, 'head'), (.88, 'amber')): c = [(e * a - .085, .72), (e * a + .085, .72), (e * a + .085, .88), (e * a - .085, .88)]; patch(sk, grown(c, .012), (0, 0, -1), 'gap', .004, 5, 4); patch(sk, c, (0, 0, -1), m, .010, 5, 4, (.012, .012, .012, .012))
        for y, m in ((.96, 'tail'), (1.13, 'amber'), (.79, 'white')): patch(sk, [(e * .98 - .075, y - .075), (e * .98 + .075, y - .075), (e * .98 + .075, y + .075), (e * .98 - .075, y + .075)], (0, 0, 1), m, .010, 4, 4, (.01, .01, .01, .01))
        tube([(e * 1.12, 2.30, L - .12), (e * 1.34, 2.34, L + .10), (e * 1.36, 2.24, L + .12)], .018, 'black'); box(min(e * 1.25, e * 1.47), max(e * 1.25, e * 1.47), 1.84, 2.24, L + .08, L + .14, 'black', .03); [patch(sk, [(a, .56), (b, .56), (b, .57), (a, .57)], (-e, 0, 0), 'gap', .003, 4, 1, axis=X) for a, b in ((-1.9, 1.9),)]
    patch(sk, [(-1.02, .40), (1.02, .40), (1.02, .60), (-1.02, .60)], (0, 0, -1), 'trim', .008, 12, 2); plate(sk, .50, 1); patch(sk, [(-1.0, .42), (1.0, .42), (1.0, .60), (-1.0, .60)], (0, 0, 1), 'trim', .008, 12, 2); plate(sk, .66, -1); patch(sk, [(-.70, .95), (.70, .95), (.70, 1.75 if decks == 2 else 1.24), (-.70, 1.75 if decks == 2 else 1.24)], (0, 0, 1), 'trim', .005, 6, 3); [patch(sk, [(-.66, y), (.66, y), (.66, y + .02), (-.66, y + .02)], (0, 0, 1), 'gap', .012, 6, 1) for y in (1.02, 1.1, 1.18)]
    [tube([(x, 1.22, L + .02), (x - .55, 1.62, L + .005)], .012, 'black') for x in (.75, -.05)]
    for q, z in enumerate((zf, zf, zr, zr)): disc(q, (1 if q % 2 == 0 else -1) * (W - .17), .48, z, .48, .14, 8, .60, 1)
    [arch_lip(e, z) for e in (1, -1) for z in (zf, zr)]; save_car(name)
def arch_lip(e, z): tube([(e * 1.235, .48 + math.sin(math.radians(a)) * .585, z + math.cos(math.radians(a)) * .585) for a in range(-14, 195, 12)], .022, 'trim')
def scooter():  # the small scooter that is parked everywhere
    setup(); paintcol((.35, .52, .50)); 
    body = loft([(-.62, rrect(.05, .52, .66, .04)), (-.52, rrect(.13, .34, .74, .09, .10)), (-.30, rrect(.19, .26, .78, .12, .13)), (-.05, rrect(.17, .28, .76, .10, .12)), (.05, rrect(.12, .30, .62, .08))], 'Paint', smooth=70, sub=2)
    loft([(.02, rrect(.15, .22, .27, .02)), (.18, rrect(.16, .21, .26, .02)), (.36, rrect(.14, .22, .28, .02))], 'Paint', smooth=60); loft([(.34, rrect(.17, .24, .30, .03)), (.42, rrect(.19, .30, .52, .05, .19)), (.46, rrect(.17, .42, .86, .06, .14)), (.42, rrect(.10, .70, .92, .04, .08))], 'Paint', smooth=70, sub=1)
    loft([(-.60, rrect(.09, .74, .79, .02)), (-.40, rrect(.13, .76, .84, .03)), (-.10, rrect(.13, .75, .83, .03)), (.06, rrect(.08, .74, .79, .02))], 'seat', smooth=60, sub=1)
    tube([(0, .24, .60), (0, .60, .50), (0, .98, .38)], .022, 'steel'); tube([(-.33, 1.02, .30), (-.14, 1.03, .37), (.14, 1.03, .37), (.33, 1.02, .30)], .014, 'steel'); [cyl(e * .30, 1.02, .31, .019, .13, 'x', 'black') for e in (1, -1)]; loft([(.33, rrect(.09, .93, 1.07, .04)), (.42, rrect(.10, .93, 1.08, .04)), (.46, rrect(.06, .95, 1.06, .04))], 'Paint', smooth=70, sub=1); cyl(0, 1.0, .462, .055, .02, 'z', 'head', seg=20); [tube([(e * .16, 1.04, .36), (e * .26, 1.18, .33)], .006, 'steel') for e in (1, -1)]; [cyl(e * .27, 1.21, .33, .05, .012, 'z', 'chrome', seg=16) for e in (1, -1)]
    loft([(.44, rrect(.05, .30, .36, .02)), (.58, rrect(.07, .40, .46, .02)), (.74, rrect(.06, .30, .36, .02))], 'Paint', smooth=70, sub=1); box(-.04, .04, .60, .66, -.665, -.625, 'tail', .01); box(-.09, .09, .44, .56, -.66, -.65, 'white'); tube([(-.14, .26, -.1), (-.16, .24, -.5)], .03, 'steel')
    for n, k, z in (('wheel_f', 0, .60), ('wheel_r', 1, -.44)): wheel(n, k, 0, .215, z, .215, .045, 5, .58)
    save_car('scooter')
ALL = {'hatchback': hatchback, 'saloon': saloon, 'policecar': lambda: saloon('police_sedan', after=lambda s, d: police(s, d, .22)), 'escort': suv, 'policesuv': lambda: suv('police_suv', after=lambda s, d: police(s, d, .27, .12)), 'van': van, 'pickup': pickup, 'cab': cab, 'taxi': taxi, 'bus': lambda: bus('bus', (.42, .012, .010), 3.05, 1, '123  CITY'), 'decker': lambda: bus('decker', (.42, .010, .008), 4.30, 2, '11  RIVERSIDE'), 'scooter': scooter}
if __name__ == '__main__':
    kit.OUT = os.environ.get('CARS_OUT', kit.OUT)
    for n in sys.argv[1:] or ALL: ALL[n]()
