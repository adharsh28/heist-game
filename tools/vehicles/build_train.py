# Builds the night train (engine, seat coach, secure coach), a freight wagon and the police helicopter as GLB files.
# Run with Blender's Python: pip install bpy, then python tools/vehicles/build_train.py [names...]
# Axes match the game: x left, y up, z forward. Lengths are metres.
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'assets', 'models', 'vehicles')
B = lambda x, y, z: Vector((x, -z, y)); MAT = {}; objs = []; PARENT = None
def mat(n, col, rough=.6, metal=0, emit=None, power=0, alpha=1):
    if n in MAT: return MAT[n]
    m = bpy.data.materials.new(n); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; c = [((int(col[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(col[i:i + 2], 16) > 10 else int(col[i:i + 2], 16) / 255 / 12.92 for i in (1, 3, 5)]
    p.inputs['Base Color'].default_value = (*c, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if emit: e = [((int(emit[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5)]; p.inputs['Emission Color'].default_value = (*e, 1); p.inputs['Emission Strength'].default_value = power
    if alpha < 1: p.inputs['Alpha'].default_value = alpha; m.surface_render_method = 'BLENDED'
    MAT[n] = m; return m
def setup():
    MAT.clear(); objs.clear(); bpy.ops.wm.read_factory_settings(use_empty=True)
    for a in (('Paint', '#1f3d33', .35, .25), ('cream', '#d9cfb4', .4, .1), ('gold', '#b8923f', .3, .9), ('roof', '#6c7072', .6, .4), ('under', '#17191a', .8, .4), ('steel', '#8d9294', .35, .9), ('rubber', '#0c0d0d', .95), ('panel', '#cfc8b8', .55), ('floor', '#3b3a3c', .7), ('seat', '#27405f', .9), ('seat2', '#1c2c42', .9), ('trim', '#a58d62', .4, .7), ('wood', '#6d4a2c', .45), ('dark', '#1b1e21', .55, .3), ('vaultsteel', '#a3a8ab', .28, .95), ('cage', '#5b6063', .45, .8), ('crate', '#7a5c37', .85), ('white', '#e6e8ea', .4, .1), ('blue', '#1f4b8f', .4, .2), ('orange', '#d9601e', .5)): mat(*a)
    mat('glass', '#8fb0bd', .06, .1, alpha=.22); mat('tint', '#0b1216', .05, .3); mat('head', '#ffffff', .2, 0, '#fff1d6', 9); mat('tail', '#7a0f0a', .3, 0, '#ff2010', 5); mat('lamp', '#ffffff', .3, 0, '#ffe2b4', 5); mat('panelLight', '#ffffff', .3, 0, '#7fd0ff', 2.5)
def add(n, me, m, smooth=40, bevel=0, seg=2, parent=None):
    o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o); me.materials.append(MAT[m]); objs.append(o)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(35); b.harden_normals = False
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(smooth)); o.parent = parent; return o
def box(x0, x1, y0, y1, z0, z1, m, bevel=0, n='b', parent=None, piv=None, seg=2):
    me = bpy.data.meshes.new(n); q = Vector(piv or (0, 0, 0)); v = [B(x - q[0], y - q[1], z - q[2]) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]; me.from_pydata(v, [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = add(n, me, m, 40, bevel, seg, parent)
    if piv: o.location = B(*piv)
    return o
def poly(pts, axis, a, b, m, bevel=0, n='p', smooth=40, seg=2, parent=None, piv=None):  # extrudes a closed outline. axis 'z': pts are (x, y); axis 'x': pts are (z, y)
    me = bpy.data.meshes.new(n); N = len(pts); q = Vector(piv or (0, 0, 0)); f = (lambda p, t: B(p[0] - q[0], p[1] - q[1], t - q[2])) if axis == 'z' else (lambda p, t: B(t - q[0], p[1] - q[1], p[0] - q[2])); v = [f(p, a) for p in pts] + [f(p, b) for p in pts]; me.from_pydata(v, [], [tuple(range(N)), tuple(range(2 * N - 1, N - 1, -1))] + [(i, (i + 1) % N, (i + 1) % N + N, i + N) for i in range(N)]); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = add(n, me, m, smooth, bevel, seg, parent)
    if piv: o.location = B(*piv)
    return o
def cyl(x, y, z, r, h, axis, m, n='c', seg=20, r2=None, parent=None, piv=None, bevel=0):
    me = bpy.data.meshes.new(n); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h); R = {'y': Matrix.Identity(4), 'x': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'z': Matrix.Rotation(math.pi / 2, 4, 'X')}[axis]; bm.transform(R); q = Vector(piv or (0, 0, 0)); bm.transform(Matrix.Translation(B(x - q[0], y - q[1], z - q[2]))); bm.to_mesh(me); bm.free(); o = add(n, me, m, 35, bevel, 2, parent)
    if piv: o.location = B(*piv)
    return o
def tube(p, r, m, n='t', seg=8, parent=None):  # a rail through points
    cu = bpy.data.curves.new(n, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = max(1, seg // 4); s = cu.splines.new('POLY'); s.points.add(len(p) - 1)
    for a, b in zip(s.points, p): a.co = (*B(*b), 1)
    o = bpy.data.objects.new(n, cu); bpy.context.collection.objects.link(o); cu.materials.append(MAT[m]); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); q = add(n, me, m, 60, parent=parent) if not me.materials else None
    if q is None: me.materials.clear(); q = add(n, me, m, 60, parent=parent)
    return q
def empty(n, x, y, z, parent=None): o = bpy.data.objects.new(n, None); bpy.context.collection.objects.link(o); o.location = B(x, y, z); o.parent = parent; return o
def save(name, keep=()):  # joins everything that never moves, by material
    root = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(root); dg = bpy.context.evaluated_depsgraph_get(); by = {}
    for o in [o for o in bpy.context.collection.objects if o.type == 'MESH']:
        if o.name.split('.')[0] in keep or o.parent and o.parent.type == 'EMPTY' and o.parent is not root: continue
        by.setdefault(o.data.materials[0].name, []).append(o)
    for k, l in by.items():
        bm = bmesh.new()
        for o in l: me = o.evaluated_get(dg).to_mesh(); me.transform(o.matrix_world); bm.from_mesh(me); o.evaluated_get(dg).to_mesh_clear()
        me = bpy.data.meshes.new('body_' + k); bm.to_mesh(me); bm.free(); me.materials.append(MAT[k]); q = bpy.data.objects.new('body_' + k, me); bpy.context.collection.objects.link(q); q.parent = root
        for p in me.polygons: p.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(38))
        for o in l: bpy.data.objects.remove(o)
    for o in list(bpy.context.collection.objects):
        if o.parent is None and o is not root: o.parent = root
    p = os.path.join(OUT, name + '.glb'); bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', export_apply=True, export_yup=True, export_animations=False, export_texcoords=False); print(name, round(os.path.getsize(p) / 1e6, 2), 'MB', sum(len(o.data.loop_triangles) or len(o.data.polygons) for o in bpy.context.collection.objects if o.type == 'MESH'))

def bogie(z):
    box(-.98, .98, .55, .78, z - 1.5, z + 1.5, 'under', .03)
    for s in (-1, 1):
        box(s * 1.0 - .07, s * 1.0 + .07, .42, .74, z - 1.75, z + 1.75, 'under', .03); box(s * 1.09 - .05, s * 1.09 + .05, .3, .62, z - .35, z + .35, 'under', .02)
        for e in (-1, 1): cyl(s * .75, .46, z + e * 1.25, .46, .13, 'x', 'steel', 'whl', 28, bevel=.02); cyl(s * .83, .46, z + e * 1.25, .16, .12, 'x', 'under', 'hub', 14); cyl(s * 1.08, .62, z + e * .8, .1, .34, 'y', 'dark', 'spring', 10)
    for e in (-1, 1): cyl(0, .46, z + e * 1.25, .08, 1.5, 'x', 'steel', 'axle', 10)
ARC = lambda n, w, y0, y1: [(-w * math.cos(math.pi * i / n), y0 + (y1 - y0) * math.sin(math.pi * i / n) ** .62) for i in range(n + 1)]
def gangway(z, s):  # rubber passage between coaches, and the door frame
    for a in range(3): t = z + s * (.05 + a * .12); poly([(-.62, 1.0), (.62, 1.0), (.62, 3.22), (-.62, 3.22)][::1], 'z', t, t + s * .07, 'rubber', 0) if False else None
    for x0, x1, y0, y1 in ((-.68, -.5, 1.0, 3.25), (.5, .68, 1.0, 3.25), (-.68, .68, 3.12, 3.28), (-.6, .6, .98, 1.13)): box(x0, x1, y0, y1, min(z, z + s * .42), max(z, z + s * .42), 'rubber', .015)
def coach(kind):
    setup(); L = 12.0; W = 1.45; wt = .07; V = 1.75; FL = 1.12; sec = kind == 'secure'
    # floor, frame
    box(-W, W, .92, FL, -L, L, 'under', .02); box(-W + wt, W - wt, FL, FL + .012, -L, L, 'floor'); box(-.7, .7, .45, .92, -4.6, 4.2, 'under', .05); box(-1.25, 1.25, .5, .9, -2.6, 1.4, 'dark', .04)
    for z in (-8.6, 8.6): bogie(z)
    # openings along each side: (z0, z1, y0, y1, what)
    doorz = [(L - .35 - 1.0, L - .35)] + [(-L + .35, -L + .35 + 1.0)]; holes = [(a, b, FL, FL + 2.02, 'door') for a, b in doorz]
    if sec: holes += [(-1.1, 1.1, FL, FL + 2.1, 'cargo')]
    else: holes += [(z - .74, z + .74, 1.98, 2.98, 'win') for z in [(-9.0 + i * 2.0) for i in range(10)]]
    holes.sort(); body_lo, body_hi = 'Paint', 'cream'
    if sec: body_hi = 'Paint'
    for s in (-1, 1):
        X = lambda a, b: (min(s * a, s * b), max(s * a, s * b)); xi, xo = X(W - wt, W); zc = -L
        def wall(z0, z1, y0, y1):
            if z1 - z0 < .005 or y1 - y0 < .005: return
            for lo, hi, m in ((y0, min(y1, 1.92), body_lo), (max(y0, 1.92), min(y1, 3.36), body_hi)):
                if hi - lo > .004: box(xi, xo, lo, hi, z0, z1, m)
            a, b = X(W - wt - .012, W - wt); box(a, b, max(y0, FL), min(y1, 3.2), z0, z1, 'dark' if sec else 'panel')
        for z0, z1, y0, y1, k in holes: wall(zc, z0, .9, 3.36); wall(z0, z1, .9, y0); wall(z0, z1, y1, 3.36); zc = z1
        wall(zc, L, .9, 3.36); a, b = X(W, W + .012); box(a, b, 1.9, 1.945, -L, L, 'gold'); box(a, b, 3.3, 3.34, -L, L, 'gold'); a, b = X(W - .02, W + .02); box(a, b, .72, .95, -L + .5, L - .5, 'under', .01)
        for z0, z1, y0, y1, k in holes:
            if k == 'win': a, b = X(W - .045, W - .03); box(a, b, y0, y1, z0, z1, 'glass'); g = X(W - wt - .02, W + .008); [box(*g, *r, 'trim', .006) for r in ((y0 - .03, y0, z0 - .03, z1 + .03), (y1, y1 + .03, z0 - .03, z1 + .03), (y0, y1, z0 - .03, z0), (y0, y1, z1, z1 + .03))]
            if k in ('door', 'cargo'):
                nm = ('door' if k == 'door' else 'cargo') + ('_l' if s > 0 else '_r') + ('1' if z0 > 0 or k == 'cargo' else '2'); e = empty(nm, 0, 0, 0); a, b = X(W - .055, W - .005); box(a, b, y0, y1, z0, z1, body_hi if k == 'door' else 'dark', .012, parent=e)
                if k == 'door': a, b = X(W - .06, W + .002); box(a, b, 2.0, 2.95, z0 + .2, z1 - .2, 'tint', .01, parent=e); tube([(s * (W + .03), 1.6, z0 + .13), (s * (W + .03), 2.2, z0 + .13)], .014, 'steel', parent=e)
                else:
                    for i in range(6): a, b = X(W, W + .03); box(a, b, y0 + .15 + i * .32, y0 + .27 + i * .32, z0 + .1, z1 - .1, 'under', .01, parent=e)
                a, b = X(W + .02, W + .2); k == 'door' and box(a, b, .62, .67, z0, z1, 'steel', .01)
        for e in (-1, 1): tube([(s * (W + .05), 1.2, e * (L - .16)), (s * (W + .05), 3.5, e * (L - .16)), (s * (W - .2), 3.86, e * (L - .16))], .016, 'steel'); [tube([(s * (W + .05), 1.3 + i * .33, e * (L - .16)), (s * (W + .05), 1.3 + i * .33, e * (L - .02)), (s * W, 1.3 + i * .33, e * (L - .02))], .012, 'steel') for i in range(7)]
    A = ARC(14, W + .03, 3.34, 4.02); I = [(x * .955, y - .06) for x, y in A]; poly(A + I[::-1], 'z', -L, L, 'roof', smooth=60)
    for z in (-8, -3, 3, 8): box(-.55, .55, 3.96, 4.13, z - .8, z + .8, 'dark', .04)
    for i in range(23): z = -11 + i; poly([(x * 1.008, y + .008) for x, y in A] + A[::-1], 'z', z, z + .05, 'roof', smooth=60) if i % 2 else None
    box(-W + wt, W - wt, 3.2, 3.23, -L, L, 'panel')
    for z in [(-10.5 + i * 1.5) for i in range(15)]: box(-.2, .2, 3.185, 3.2, z - .5, z + .5, 'lamp')
    for e in (-1, 1):  # ends with a passage door in the middle
        z = e * L; z0, z1 = min(z, z - e * .08), max(z, z - e * .08)
        for x0, x1, y0, y1 in ((-W, -.5, .9, 3.4), (.5, W, .9, 3.4), (-.5, .5, FL + 2.0, 3.4)): box(x0, x1, y0, y1, z0, z1, 'Paint')
        poly(A + [(W, 3.34), (-W, 3.34)], 'z', z0, z1, 'Paint'); gangway(z, e)
        for x in (-1.1, 1.1): cyl(x, 1.02, z + e * .2, .2, .06, 'z', 'steel', 'buf', 18); cyl(x, 1.02, z + e * .08, .08, .24, 'z', 'under', 'bst', 10); cyl(x, 3.05, z + e * .02, .09, .05, 'z', 'tail', 'tl', 14)
        zi = e * (L - V); g0, g1 = min(zi, zi - e * .05), max(zi, zi - e * .05)
        for x0, x1, y0, y1 in ((-W + wt, -.48, FL, 3.2), (.48, W - wt, FL, 3.2), (-.48, .48, FL + 2.02, 3.2)): box(x0, x1, y0, y1, g0, g1, 'wood' if not sec else 'dark')
    dn = empty('gate_f', -.5, 0, L - .04); box(0, 1.0, FL, FL + 2.0, -.035, .035, 'dark' if sec else 'panel', .01, parent=dn); box(.3, .7, 2.1, 2.85, -.04, .04, 'glass' if not sec else 'steel', parent=dn)
    db = empty('gate_b', -.5, 0, -L + .04); box(0, 1.0, FL, FL + 2.0, -.035, .035, 'dark' if sec else 'panel', .01, parent=db); box(.3, .7, 2.1, 2.85, -.04, .04, 'glass' if not sec else 'steel', parent=db)
    if not sec:
        for i in range(9):
            z = -8.0 + i * 2.0
            for s in (-1, 1):
                box(min(s * .5, s * 1.32), max(s * .5, s * 1.32), 1.72, 1.76, z - .28, z + .28, 'wood', .012); cyl(s * 1.2, 1.42, z, .03, .6, 'y', 'steel', 'leg', 8)
                for e in (-1, 1):
                    c = z + e * .72; q = lambda a, b: (min(s * a, s * b), max(s * a, s * b))
                    for w0, w1 in ((.46, .87), (.89, 1.3)): box(*q(w0, w1), 1.42, 1.56, c - .22, c + .24, 'seat', .05); box(*q(w0, w1), 1.52, 2.12, c + e * .2 - .055, c + e * .2 + .055, 'seat', .05); box(*q(w0 + .06, w1 - .06), 2.1, 2.3, c + e * .22 - .045, c + e * .22 + .045, 'cream', .035)
                    box(*q(.48, 1.28), FL, 1.42, c - .1, c + .14, 'seat2', .02); box(*q(.43, .47), 1.62, 1.68, c - .2, c + .22, 'trim', .01)
        for s in (-1, 1):
            for x in (.98, 1.12, 1.26): tube([(s * x, 2.98 + (x - .98) * .05, -9.9), (s * x, 2.98 + (x - .98) * .05, 9.9)], .012, 'steel')
            for i in range(11): z = -9.9 + i * 1.98; tube([(s * .95, 2.97, z), (s * 1.36, 3.0, z)], .012, 'steel')
            r = [(.3, 'crate', .5), (.42, 'dark', -4.2), (.36, 'seat', 6.4), (.34, 'under', -7.7), (.4, 'wood', 3.1)]
            for w, m, z in r: box(min(s * 1.0, s * 1.34), max(s * 1.0, s * 1.34), 3.0, 3.17, z - w, z + w, m, .03)
    else:
        for s in (-1, 1):
            for z0 in (3.0, 5.2, 7.4):  # storage cages
                for i in range(7): tube([(s * .62, FL, z0 + i * .3), (s * .62, 3.1, z0 + i * .3)], .012, 'cage')
                for y in (1.7, 2.4, 3.1): tube([(s * .62, y, z0), (s * .62, y, z0 + 1.8)], .014, 'cage')
                for y in (1.62, 2.32): box(min(s * .7, s * 1.36), max(s * .7, s * 1.36), y, y + .03, z0, z0 + 1.8, 'steel')
                for k, (a, h, m) in enumerate(((.25, .34, 'crate'), (.85, .26, 'dark'), (1.4, .4, 'crate'))): box(min(s * .78, s * 1.28), max(s * .78, s * 1.28), 1.66 + (k % 2) * .7, 1.66 + (k % 2) * .7 + h, z0 + a, z0 + a + .45, m, .02)
            box(min(s * .85, s * 1.36), max(s * .85, s * 1.36), 1.52, 1.6, -4.6, -2.4, 'seat2', .03); box(min(s * 1.28, s * 1.36), max(s * 1.28, s * 1.36), 1.6, 2.2, -4.6, -2.4, 'seat2', .03)
        # vault wall and door
        vz = -8.4; ring = [(math.cos(a) * .92, 2.12 + math.sin(a) * .92) for a in [i * math.pi / 24 for i in range(48)]]
        for x0, x1, y0, y1 in ((-W + wt, -.92, FL, 3.2), (.92, W - wt, FL, 3.2), (-.92, .92, 3.04, 3.2), (-.92, .92, FL, 1.2)): box(x0, x1, y0, y1, vz - .3, vz, 'vaultsteel', .01)
        for sx in (-1, 1):
            for sy in (-1, 1):
                q = [(sx * .92, 2.12 + sy * .92)] + [(sx * math.cos(t) * .92, 2.12 + sy * math.sin(t) * .92) for t in [i * math.pi / 2 / 8 for i in range(9)]]; poly(q, 'z', vz - .3, vz, 'vaultsteel')
        vd = empty('vault_door', .95, 2.12, vz + .02); cyl(-.95, 0, .05, .9, .22, 'z', 'vaultsteel', 'vd', 48, parent=vd, bevel=.03); cyl(-.95, 0, .18, .66, .06, 'z', 'steel', 'vd2', 40, parent=vd, bevel=.015)
        for i in range(10): a = i * math.pi / 5; cyl(-.95 + math.cos(a) * .78, math.sin(a) * .78, .17, .045, .06, 'z', 'dark', 'bolt', 12, parent=vd)
        dl = empty('dial', -.95, 0, .24, vd); cyl(0, 0, 0, .2, .07, 'z', 'dark', 'dl', 32, parent=dl, bevel=.012); box(-.012, .012, .1, .19, .03, .045, 'panelLight', parent=dl)
        for i in range(5): a = i * math.pi * 2 / 5; tube([(math.cos(a) * .12, math.sin(a) * .12, .05), (math.cos(a) * .4, math.sin(a) * .4, .05)], .02, 'steel', parent=dl)
        box(.98, 1.2, 2.2, 2.55, vz, vz + .06, 'dark', .01); box(1.01, 1.17, 2.36, 2.5, vz + .06, vz + .066, 'panelLight'); box(-.5, .5, 1.5, 1.56, vz - 1.6, vz - .9, 'steel', .01); [box(x - .03, x + .03, FL, 1.5, z - .03, z + .03, 'steel') for x in (-.44, .44) for z in (vz - 1.54, vz - .96)]
        for z in (vz - 1.9,): box(-W + wt, W - wt, FL, 3.2, z - .05, z, 'dark')
        hp = empty('hatch', 0, 3.98, 1.9); box(-.45, .45, 0, .08, -.45, .45, 'dark', .02, parent=hp); tube([(-.15, .1, 0), (-.15, .16, 0), (.15, .16, 0), (.15, .1, 0)], .015, 'steel', parent=hp)
    save('train_' + ('secure' if sec else 'coach'))
def engine():
    setup(); L = 9.5; W = 1.46; side = [(-L + .2, .82), (L - .2, .82), (L, 1.2), (L - .12, 2.2), (L - 1.05, 3.62), (L - 1.7, 3.8), (-L + 1.7, 3.8), (-L + 1.05, 3.62), (-L + .12, 2.2), (-L, 1.2)]
    poly(side, 'x', -W, W, 'Paint', .16, seg=4); poly([(x, y) for x, y in ((-L + 1.55, 3.2), (L - 1.55, 3.2), (L - 1.9, 3.7), (-L + 1.9, 3.7))], 'x', -W - .004, W + .004, 'cream', .0)
    for e in (-1, 1):
        n = Vector((0, 1.05, 1.42)).normalized()
        def face(x0, x1, t0, t1, m, off):  # a pane lying on the sloping front
            P = lambda x, t: (x, 2.2 + (3.62 - 2.2) * t + n.z * 0 + off * .59, e * (L - .12 - .93 * t + off * .81)); me = bpy.data.meshes.new('f'); me.from_pydata([B(*P(x0, t0)), B(*P(x1, t0)), B(*P(x1 * .97, t1)), B(*P(x0 * .97, t1))], [], [(0, 1, 2, 3)]); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.faces.ensure_lookup_table(); f = bm.faces[0]; (f.normal.dot(B(0, .5, e)) < 0) and f.normal_flip(); bm.to_mesh(me); bm.free(); add('f', me, m)
        face(-1.22, 1.22, .06, .9, 'rubber', .012); face(-1.17, -.03, .1, .86, 'tint', .02); face(.03, 1.17, .1, .86, 'tint', .02)
        for x in (-1.0, 1.0): box(x - .2, x + .2, 1.42, 1.62, e * L - .1 if e < 0 else L - .1, e * L + .1 if e < 0 else L + .02, 'dark', .02) if False else cyl(x, 1.55, e * (L - .03), .13, .09, 'z', 'head' if e > 0 else 'tail', 'hl', 20); cyl(x, 1.55, e * (L - .05), .17, .09, 'z', 'steel', 'hr', 20)
        cyl(0, 3.66, e * (L - 1.05), .11, .16, 'z', 'head' if e > 0 else 'dark', 'hl', 18); box(-1.3, 1.3, .32, .84, e * L - .35 if e > 0 else -L + .05, e * L - .05 if e > 0 else -L + .35, 'under', .05)
        for x in (-1.1, 1.1): cyl(x, 1.02, e * (L + .2), .22, .07, 'z', 'steel', 'buf', 18); cyl(x, 1.02, e * (L + .05), .09, .3, 'z', 'under', 'bst', 12)
        box(-1.35, 1.35, 1.9, 1.96, e * L - .16 if e > 0 else -L + .02, e * L - .02 if e > 0 else -L + .16, 'gold')
        for s in (-1, 1):  # cab side door and window
            a, b = min(s * W, s * (W + .014)), max(s * W, s * (W + .014)); z = e * (L - 2.35); box(a, b, 1.15, 3.12, z - .36, z + .36, 'dark'); box(a - .003, b + .003, 1.18, 3.09, z - .33, z + .33, 'Paint'); box(a - .006, b + .006, 2.2, 2.95, z - .24, z + .24, 'tint', .01); z = e * (L - 1.62); box(a, b, 2.3, 2.95, z - .28, z + .26, 'tint', .01)
            for zz in (z - .75 * e - .42, z - .75 * e + .42): tube([(s * (W + .06), 1.2, zz), (s * (W + .06), 2.6, zz)], .015, 'steel')
            for i in range(3): box(min(s * 1.2, s * 1.5), max(s * 1.2, s * 1.5), .45 + i * .24, .48 + i * .24, e * (L - 2.35) - .3, e * (L - 2.35) + .3, 'steel')
    for s in (-1, 1):
        a, b = min(s * W, s * (W + .012)), max(s * W, s * (W + .012)); box(a, b, 1.86, 1.93, -L + .4, L - .4, 'gold'); box(a, b, 2.92, 2.96, -L + 1.3, L - 1.3, 'gold')
        for z in (-4.4, -2.2, 0, 2.2, 4.4):
            box(a, b + .004 if s > 0 else b, 2.12, 2.82, z - .85, z + .85, 'dark', .01)
            for i in range(9): y = 2.17 + i * .07; box(min(s * W, s * (W + .035)), max(s * W, s * (W + .035)), y, y + .022, z - .8, z + .8, 'steel')
        box(min(s * 1.1, s * 1.42), max(s * 1.1, s * 1.42), .5, .85, -2.6, 2.6, 'dark', .04)
    for z in (-5.7, 5.7): bogie(z)
    box(-.95, .95, 3.78, 4.0, -5.8, 5.8, 'dark', .05)
    for z in (-4.6, -1.5, 1.6, 4.7): cyl(0, 4.02, z, .55, .06, 'y', 'steel', 'fan', 28); cyl(0, 4.05, z, .42, .05, 'y', 'under', 'fan2', 28)
    for z0, up in ((-6.7, 1), (6.7, 0)):  # pantographs, the rear one is up
        h = 1.75 if up else .35
        for x in (-.45, .45): cyl(x, 3.95, z0, .06, .3, 'y', 'cream', 'ins', 12)
        for x in (-.35, .35): tube([(x, 4.08, z0 - .5), (x * .8, 4.08 + h * .5, z0 + .75), (x * .7, 4.08 + h, z0 - .1)], .022, 'steel')
        tube([(-.95, 4.02 + h, z0 - .1), (-.7, 4.1 + h, z0 - .1), (.7, 4.1 + h, z0 - .1), (.95, 4.02 + h, z0 - .1)], .03, 'dark')
    save('train_engine')
def freight():
    setup(); box(-1.3, 1.3, .95, 1.12, -6.8, 6.8, 'under', .03); box(-.35, .35, .6, .95, -5, 5, 'under', .03)
    for z in (-4.9, 4.9): bogie(z)
    mat('boxA', '#8c2f22', .6, .3); box(-1.22, 1.22, 1.15, 3.74, -6.1, 6.1, 'boxA', .03)
    for i in range(41):
        z = -6 + i * .3
        for s in (-1, 1): box(min(s * 1.22, s * 1.255), max(s * 1.22, s * 1.255), 1.28, 3.6, z - .07, z + .07, 'boxA', .012)
    for z in (-6.12, 6.12):
        for x in (-.9, -.3, .3, .9): cyl(x, 2.4, z, .022, 2.3, 'y', 'steel', 'bar', 8)
        for x in (-1.0, 1.0): cyl(x, 1.02, z * 1.13, .2, .06, 'z', 'steel', 'buf', 16)
    save('freight_wagon')
def heli():
    setup(); S = [(3.05, 1.35, .05, .05), (2.9, 1.36, .42, .34), (2.4, 1.45, .72, .62), (1.5, 1.62, .86, .86), (.3, 1.72, .9, .98), (-.9, 1.78, .82, .92), (-1.7, 1.92, .5, .62), (-2.4, 2.08, .27, .32), (-5.6, 2.35, .15, .17), (-6.1, 2.4, .08, .1)]; N = 24; v = []; F = []
    for z, y, w, h in S:
        for i in range(N): a = i * 2 * math.pi / N; c, s = math.cos(a), math.sin(a); v.append(B(math.copysign(abs(c) ** .8, c) * w, y + math.copysign(abs(s) ** .85, s) * h, z))
    for k in range(len(S) - 1):
        for i in range(N): a = k * N + i; b = k * N + (i + 1) % N; F.append((a, b, b + N, a + N))
    me = bpy.data.meshes.new('hull'); me.from_pydata(v, [], F + [tuple(range(N)), tuple(range(len(v) - 1, len(v) - N - 1, -1))]); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = add('hull', me, 'white', 60); me.materials.append(MAT['tint']); me.materials.append(MAT['blue'])
    for p in me.polygons:
        c = p.center; z, y = -c.y, c.z
        if z > .2 and y > 1.62 - max(0, z - 1.8) * .3 and p.normal.y < .55: p.material_index = 1
        elif y < 1.42 and z > -2 or z < -3 and z > -4.4: p.material_index = 2
    o.name = 'hull'; me2 = o.data
    for s in (-1, 1): tube([(s * 1.05, .22, 2.1), (s * 1.05, .1, 1.7), (s * 1.05, .1, -1.6)], .04, 'dark'); tube([(s * .5, .95, .9), (s * 1.05, .12, .9)], .035, 'dark'); tube([(s * .5, .95, -.8), (s * 1.05, .12, -.8)], .035, 'dark'); box(min(s * .05, s * .75), max(s * .05, s * .75), 2.36, 2.4, -5.3, -4.9, 'blue', .01)
    poly([(-6.4, 2.2), (-5.7, 2.2), (-6.1, 3.35), (-6.6, 3.35)], 'x', -.04, .04, 'blue', .015); box(-.45, .45, 2.62, 2.9, -1.2, .7, 'white', .1, seg=4); cyl(0, 3.02, -.2, .07, .34, 'y', 'steel', 'mast', 12)
    r = empty('rotor', 0, 3.2, -.2); [box(-.13, .13, 0, .025, .2, 5.0, 'dark', parent=r) for _ in (0,)]; [box(-.13, .13, 0, .025, -5.0, -.2, 'dark', parent=r)]; [box(.2, 5.0, 0, .025, -.13, .13, 'dark', parent=r)]; [box(-5.0, -.2, 0, .025, -.13, .13, 'dark', parent=r)]; cyl(0, 0, 0, .2, .14, 'y', 'steel', 'rh', 16, parent=r)
    t = empty('tailrotor', .12, 2.75, -6.15); box(-.015, .015, -.75, .75, -.06, .06, 'dark', parent=t); box(-.015, .015, -.06, .06, -.75, .75, 'dark', parent=t)
    l = empty('search', 0, .72, 1.9); cyl(0, 0, 0, .17, .26, 'z', 'dark', 'sl', 18, parent=l); cyl(0, 0, .14, .15, .02, 'z', 'head', 'sg', 18, parent=l); mat('LightRed', '#7a0f0a', .3, 0, '#ff2010', 5); cyl(0, .78, -.6, .07, .08, 'y', 'LightRed', 'beacon', 10)
    # the hull keeps its three materials
    dg = bpy.context.evaluated_depsgraph_get(); save('helicopter', keep=('hull',))
ALL = {'engine': engine, 'coach': lambda: coach('seat'), 'secure': lambda: coach('secure'), 'freight': freight, 'heli': heli}
for k in sys.argv[1:] or ALL: ALL[k]()
