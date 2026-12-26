# Modelling helpers shared by the vehicle and ship builders. They run inside Blender's Python (pip install bpy).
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
def save(name, keep=(), uv=False):  # joins everything that never moves, by material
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
    p = os.path.join(OUT, name + '.glb'); bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', export_apply=True, export_yup=True, export_animations=False, export_texcoords=uv); print(name, round(os.path.getsize(p) / 1e6, 2), 'MB', sum(len(o.data.loop_triangles) or len(o.data.polygons) for o in bpy.context.collection.objects if o.type == 'MESH'))

def clear(): MAT.clear(); objs.clear(); bpy.ops.wm.read_factory_settings(use_empty=True)
def loft(secs, m, n='l', smooth=50, close=True, parent=None, sub=0):  # a skin over outlines: secs = [(z, [(x, y), ...]), ...], every outline with the same number of points
    me = bpy.data.meshes.new(n); N = len(secs[0][1]); v = [B(x, y, z) for z, o in secs for x, y in o]; f = []
    for i in range(len(secs) - 1):
        for k in range(N if close else N - 1): a = i * N + k; b = i * N + (k + 1) % N; f.append((a, b, b + N, a + N))
    if close: f.append(tuple(range(N))[::-1]); f.append(tuple((len(secs) - 1) * N + k for k in range(N)))
    me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = add(n, me, m, smooth, parent=parent)
    if sub: s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    return o
def rrect(w, y0, y1, r=.12, top=None, k=3):  # rounded outline of a car body, seen from the front; top = half width at the top
    t = w if top is None else top; pts = []; c = [(w - r, y0 + r, -90), (t - r, y1 - r, 0), (-t + r, y1 - r, 90), (-w + r, y0 + r, 180)]
    for cx, cy, a in c:
        for i in range(k + 1): q = math.radians(a + 90 * i / k); pts.append((cx + math.cos(q) * r, cy + math.sin(q) * r))
    return pts
def cut(o, c):  # takes the shape c out of o
    m = o.modifiers.new('cut', 'BOOLEAN'); m.object = c; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); old = o.data; o.data = me; bpy.data.meshes.remove(old); objs.remove(c) if c in objs else 0; bpy.data.objects.remove(c)
    for p in o.data.polygons: p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(42)); return o
def text(s, x, y, z, size, m, face='left', depth=.006):  # raised letters; face = the side they look at
    cu = bpy.data.curves.new('txt', 'FONT'); cu.body = s; cu.size = size; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = depth; cu.resolution_u = 2; o = bpy.data.objects.new('txt', cu); bpy.context.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    R = {'front': Matrix.Rotation(math.pi / 2, 4, 'X'), 'back': Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X'), 'left': Matrix.Rotation(math.pi / 2, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X'), 'right': Matrix.Rotation(-math.pi / 2, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X'), 'up': Matrix.Identity(4)}[face]
    me.transform(Matrix.Translation(B(x, y, z)) @ R); me.materials.clear(); return add('txt', me, m, 30)
def wheel(name, k, x, y, z, r, w, spokes=6, rim=.62, twin=0):  # an axle point, a part that spins, and in it tyre, rim and spokes
    a = empty(name, x, y, z); s = empty('spin_%d' % k, 0, 0, 0, a); e = 1 if x >= 0 else -1; me = bpy.data.meshes.new('t'); P = [(-w, r * rim), (-w, r * .9), (-w * .82, r * .98), (-w * .4, r), (w * .4, r), (w * .82, r * .98), (w, r * .9), (w, r * rim)]; N = 32
    v = [B(px, math.cos(t) * pr, math.sin(t) * pr) for i in range(N) for px, pr in P for t in (i / N * 2 * math.pi,)]; f = [((i * 8 + j), (i * 8 + j + 1), (((i + 1) % N) * 8 + j + 1), (((i + 1) % N) * 8 + j)) for i in range(N) for j in range(8)]; f = [q if (q[0] % 8) < 7 else (q[0], q[0] - 7, q[3] - 7, q[3]) for q in f]; me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); add('t', me, 'rubber', 50, parent=s)
    if x: cyl(e * w * .1, 0, 0, r * rim * .97, w * .3, 'x', 'dark', 'rb', 24, parent=s)
    sides = [e] if x else [-1, 1]
    for q in sides:
        cyl(q * w * .55, 0, 0, r * .17, w * .5, 'x', 'steel', 'hub', 14, parent=s)
        for i in range(spokes):
            b = box(-w * .12, w * .12, r * .1, r * rim * .97, -r * .062, r * .062, 'steel', r * .02, 'sp', s, seg=1); b.rotation_euler = (i / spokes * 2 * math.pi, 0, 0); b.location = B(q * w * .55, 0, 0)
    me = bpy.data.meshes.new('rg'); P = [(-w * .9, r * rim * .93), (-w * .9, r * rim * 1.01), (w * .9, r * rim * 1.01), (w * .9, r * rim * .93)]; v = [B(px, math.cos(t) * pr, math.sin(t) * pr) for i in range(N) for px, pr in P for t in (i / N * 2 * math.pi,)]; f = [(i * 4 + j, i * 4 + (j + 1) % 4, ((i + 1) % N) * 4 + (j + 1) % 4, ((i + 1) % N) * 4 + j) for i in range(N) for j in range(4)]; me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); add('rg', me, 'steel', 40, parent=s); return a
def save_car(name, uv=False):  # like save(), but the still parts sit in a group called body, which leans in bends
    b = bpy.data.objects.new('body', None); bpy.context.collection.objects.link(b)
    for o in list(bpy.context.collection.objects):
        if o.type == 'MESH' and not (o.parent and o.parent.type == 'EMPTY'): o.parent = b
    dg = bpy.context.evaluated_depsgraph_get(); by = {}
    for o in bpy.context.collection.objects:
        if o.type == 'MESH': by.setdefault((o.parent.name, o.data.materials[0].name), []).append(o)
    for (pn, k), l in by.items():
        P = bpy.data.objects[pn]; inv = P.matrix_world.inverted(); bm = bmesh.new()
        for o in l: me = o.evaluated_get(dg).to_mesh(); me.transform(inv @ o.matrix_world); bm.from_mesh(me); o.evaluated_get(dg).to_mesh_clear()
        me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); me.materials.append(MAT[k]); q = bpy.data.objects.new('p_' + k, me); bpy.context.collection.objects.link(q); q.parent = P
        for p in me.polygons: p.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(40))
        for o in l: bpy.data.objects.remove(o)
    root = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(root)
    for o in list(bpy.context.collection.objects):
        if o.parent is None and o is not root: o.parent = root
    p = os.path.join(OUT, name + '.glb'); bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', export_apply=True, export_yup=True, export_animations=False, export_texcoords=uv); print(name, round(os.path.getsize(p) / 1e6, 2), 'MB', sum(len(o.data.polygons) for o in bpy.context.collection.objects if o.type == 'MESH'), 'faces')
