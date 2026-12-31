# The aircraft and vehicles of month 5: the freight plane with its hold and cockpit, a dune buggy, a baggage tug, and everything that stands on
# the apron (freight terminal, loader, dollies, stairs, fuel truck, parachutes). Runs inside Blender (Text Editor, or a script through its Python).
# Axes match the game: x left, y up, z forward. Lengths are metres. Everything is built in a scene of its own, "Month 5"; other scenes stay as they are.
import bpy, bmesh, math, os, tempfile
from mathutils import Vector, Matrix
SC = bpy.data.scenes.get('Month 5') or bpy.data.scenes.new('Month 5'); COL = None; MAT = {}
B = lambda x, y, z: Vector((x, -z, y)); lin = lambda h: [((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 3294.6 for i in (1, 3, 5)]
def mat(n, col, rough=.6, metal=0, emit=None, power=0, alpha=1):
    m = MAT.get(n) or bpy.data.materials.get('m5_' + n) or bpy.data.materials.new('m5_' + n); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (*lin(col), 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal; m.diffuse_color = (*lin(col), 1)
    if emit: p.inputs['Emission Color'].default_value = (*lin(emit), 1); p.inputs['Emission Strength'].default_value = power
    if alpha < 1: p.inputs['Alpha'].default_value = alpha; m.surface_render_method = 'BLENDED'
    MAT[n] = m
for a in [('Paint', '#b8502a', .38, .3), ('skin', '#e9e7e1', .34, .25), ('belly', '#8b9298', .45, .35), ('band', '#b3541e', .38, .2), ('dark', '#17191b', .7), ('rubber', '#141415', .88), ('steel', '#9a9fa3', .34, .85), ('frame', '#5c6468', .5, .5), ('liner', '#c9c8bd', .75), ('floor', '#5a5f60', .6, .4), ('panel', '#8f9a92', .7), ('net', '#c9772a', .8), ('alu', '#c3c9cc', .38, .75), ('crate', '#8a6a42', .85), ('safe', '#2d3338', .38, .75), ('gold', '#c9a24a', .3, .9), ('red', '#a8231a', .5), ('yellow', '#e0a51c', .5), ('white', '#eceae2', .5), ('orange', '#e8641a', .6), ('concrete', '#b9ad98', .9), ('metal', '#c2c6c4', .5, .3), ('cloth', '#d8cfae', .9), ('lamp', '#ffffff', .5, 0, '#ffe6bc', 5), ('head', '#ffffff', .3, 0, '#fff0d0', 6), ('tail', '#ff2a18', .4, 0, '#ff2010', 2.5), ('screen', '#0a1614', .3, 0, '#5ad0b0', 2.2), ('glass', '#1a2a30', .08, .2, None, 0, .42), ('tint', '#12181c', .1, .3)]: mat(*a)
def link(o, parent=None): COL.objects.link(o); o.parent = parent; return o
def add(n, me, m, smooth=40, bevel=0, seg=2, parent=None):
    o = link(bpy.data.objects.new(n, me), parent); me.materials.append(MAT[m])
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(35)
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(smooth)); return o
def solid(n, v, f, m, smooth=40, bevel=0, parent=None, seg=2, fix=True):
    me = bpy.data.meshes.new(n); me.from_pydata([B(*p) for p in v], [], f)
    if fix: bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return add(n, me, m, smooth, bevel, seg, parent)
def box(x0, x1, y0, y1, z0, z1, m, bevel=0, parent=None, n='b'): return solid(n, [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, 40, bevel, parent)
def loft(secs, m, n='l', smooth=50, close=True, caps=True, parent=None, flip=False, fix=True):
    N = len(secs[0][1]); v = [(x, y, z) for z, o in secs for x, y in o]; f = []
    for i in range(len(secs) - 1):
        for k in range(N if close else N - 1): a = i * N + k; b = i * N + (k + 1) % N; f.append((a, b, b + N, a + N) if not flip else (a, a + N, b + N, b))
    if caps and close: f.append(tuple(range(N))[::-1]); f.append(tuple((len(secs) - 1) * N + k for k in range(N)))
    return solid(n, v, f, m, smooth, 0, parent, fix=fix)
def poly(pts, axis, a, b, m, bevel=0, smooth=40, parent=None):  # a closed outline pulled along an axis. 'z': pts are (x, y); 'x': (z, y); 'y': (x, z)
    f = {'z': lambda p, t: (p[0], p[1], t), 'x': lambda p, t: (t, p[1], p[0]), 'y': lambda p, t: (p[0], t, p[1])}[axis]; N = len(pts); return solid('p', [f(p, a) for p in pts] + [f(p, b) for p in pts], [tuple(range(N)), tuple(range(2 * N - 1, N - 1, -1))] + [(i, (i + 1) % N, (i + 1) % N + N, i + N) for i in range(N)], m, smooth, bevel, parent)
def cyl(x, y, z, r, h, axis, m, seg=20, r2=None, bevel=0, parent=None, n='c'):
    r2 = r if r2 is None else r2; a = [i / seg * 2 * math.pi for i in range(seg)]; P = {'y': lambda c, s, t: (x + c, y + t, z + s), 'x': lambda c, s, t: (x + t, y + c, z + s), 'z': lambda c, s, t: (x + c, y + s, z + t)}[axis]; v = [P(math.cos(t) * r, math.sin(t) * r, -h / 2) for t in a] + [P(math.cos(t) * r2, math.sin(t) * r2, h / 2) for t in a]
    return solid(n, v, [tuple(range(seg))[::-1], tuple(range(seg, 2 * seg))] + [(i, (i + 1) % seg, (i + 1) % seg + seg, i + seg) for i in range(seg)], m, 40, bevel, parent)
def tube(p, r, m, seg=8, parent=None):
    v = []; f = []; P = [Vector(q) for q in p]
    for i, q in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); u = d.cross(Vector((0, 1, 0)) if abs(d.y) < .9 else Vector((1, 0, 0))).normalized(); w = d.cross(u); v += [tuple(q + (u * math.cos(t) + w * math.sin(t)) * r) for t in (k / seg * 2 * math.pi for k in range(seg))]
    for i in range(len(P) - 1): f += [(i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k) for k in range(seg)]
    return solid('t', v, f + [tuple(range(seg))[::-1], tuple((len(P) - 1) * seg + k for k in range(seg))], m, 60, 0, parent)
def empty(n, x=0, y=0, z=0, parent=None): o = link(bpy.data.objects.new(n, None), parent); o.location = B(x, y, z); return o
def oval(w, y0, y1, n=28, p=2.35, a0=0, a1=360): cy, h = (y0 + y1) / 2, (y1 - y0) / 2; return [(math.copysign(abs(math.cos(t)) ** (2 / p), math.cos(t)) * w, cy + math.copysign(abs(math.sin(t)) ** (2 / p), math.sin(t)) * h) for t in (math.radians(a0 + (a1 - a0) * i / (n if a1 - a0 == 360 else n - 1)) for i in range(n))]
def start(name):
    global COL
    for c in [c for c in bpy.data.collections if c.name == name]:
        for o in list(c.objects): bpy.data.objects.remove(o)
        bpy.data.collections.remove(c)
    COL = bpy.data.collections.new(name); SC.collection.children.link(COL)
OUT = {}
def save(name, groups=()):  # joins what never moves, by material; children of an empty stay with it. Returns the .glb as bytes
    bpy.context.window.scene = SC; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); by = {}; root = bpy.data.objects.new(name, None); COL.objects.link(root)
    for o in COL.objects:
        for i, m in enumerate(o.data.materials) if o.type == 'MESH' else (): by.setdefault((o.parent.name if o.parent else '', m.name), []).append((o, i))
    for (pn, k), l in by.items():
        P = bpy.data.objects.get(pn) if pn else None; inv = P.matrix_world.inverted() if P else Matrix(); bm = bmesh.new()
        for o, i in l:
            e = o.evaluated_get(dg); me = e.to_mesh(); me.transform(inv @ o.matrix_world); b1 = bmesh.new(); b1.from_mesh(me); e.to_mesh_clear(); bmesh.ops.delete(b1, geom=[f for f in b1.faces if f.material_index != i], context='FACES')
            for f in b1.faces: f.material_index = 0
            t = bpy.data.meshes.new('t'); b1.to_mesh(t); b1.free(); bm.from_mesh(t); bpy.data.meshes.remove(t)
        me = bpy.data.meshes.new('body_' + k[3:]); bm.to_mesh(me); bm.free(); me.materials.append(MAT[k[3:]]); q = bpy.data.objects.new((pn or 'body') + '_' + k[3:], me); COL.objects.link(q); q.parent = P or root
        for p in me.polygons: p.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(40))
    for o in {o for l in by.values() for o, _ in l}: bpy.data.objects.remove(o)
    for o in COL.objects:
        if o.parent is None and o is not root: o.parent = root
    for o in SC.objects: o.select_set(False)
    for o in COL.objects: o.select_set(True)
    for n, m in MAT.items(): m.name = n
    d = tempfile.mkdtemp(); p = os.path.join(d, name + '.glb'); bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_animations=False, export_texcoords=False, use_active_scene=True); OUT[name] = open(p, 'rb').read(); os.remove(p); os.rmdir(d)
    for n, m in MAT.items(): m.name = 'm5_' + n
    return sum(len(o.data.polygons) for o in COL.objects if o.type == 'MESH')
def wheel(name, k, x, y, z, r, w, m='steel', knob=0):
    a = empty(name, x, y, z); s = empty('spin_%d_%s' % (k, COL.name[:3]), 0, 0, 0, a); e = 1 if x >= 0 else -1; P = [(-w, r * .6), (-w, r * .9), (-w * .8, r * .98), (-w * .4, r), (w * .4, r), (w * .8, r * .98), (w, r * .9), (w, r * .6)]; N = 28
    v = [(px, math.cos(t) * pr, math.sin(t) * pr) for t in (i / N * 2 * math.pi for i in range(N)) for px, pr in P]; f = [(i * 8 + j, i * 8 + j + 1, ((i + 1) % N) * 8 + j + 1, ((i + 1) % N) * 8 + j) for i in range(N) for j in range(7)] + [(i * 8, i * 8 + 7, ((i + 1) % N) * 8 + 7, ((i + 1) % N) * 8)[::-1] for i in range(N)]; solid('t', v, f, 'rubber', 40, 0, s)
    for i in range(N if knob else 0):
        t = i / N * 2 * math.pi; q = (i % 2 * 2 - 1) * w * .45; c, d = math.cos(t), math.sin(t); solid('k', [(q + u * w * .4, c * rr - d * g * .045, d * rr + c * g * .045) for u in (-1, 1) for rr in (r * .97, r * 1.06) for g in (-1, 1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], 'rubber', 40, 0, s)
    cyl(e * w * .35, 0, 0, r * .6, w * .5, 'x', m, 24, parent=s); cyl(e * w * .7, 0, 0, r * .2, w * .5, 'x', 'dark', 12, parent=s)
    for i in range(6): t = i / 6 * 2 * math.pi; cyl(e * w * .66, math.cos(t) * r * .4, math.sin(t) * r * .4, r * .09, .03, 'x', 'dark', 8, parent=s)

def decal(on, pts, m, lift=.025, n=6):  # a four-cornered patch that lies on another shape
    from mathutils.bvhtree import BVHTree
    bm = bmesh.new(); bm.from_mesh(on.data); t = BVHTree.FromBMesh(bm); bm.free(); P = [B(*p) for p in pts]; v = []
    for i in range(n + 1):
        for j in range(n + 1): a = P[0].lerp(P[1], i / n); b = P[3].lerp(P[2], i / n); q, nn, _, _ = t.find_nearest(a.lerp(b, j / n)); nn = nn if nn.dot(q - Vector((0, q.y, 3.5))) > 0 else -nn; w = q + nn * lift; v.append((w.x, w.z, -w.y))
    c = sum((Vector(p) for p in v), Vector()) / len(v); f = [(i * (n + 1) + j, (i + 1) * (n + 1) + j, (i + 1) * (n + 1) + j + 1, i * (n + 1) + j + 1) for i in range(n) for j in range(n)]; a, b, d = (Vector(v[k]) for k in f[0][:3]); out = (b - a).cross(d - a).dot(c - Vector((0, 3.5, c.z))) > 0; return solid('d', v, f if out else [q[::-1] for q in f], m, 60, fix=False)

# ---------- the freight plane: high wing, two engines, a ramp at the back
def freighter():
    start('freighter'); [setattr(m, 'use_backface_culling', k in ('skin', 'belly', 'tint')) for k, m in MAT.items()]; S = [(17.9, .12, 3.0, 3.3), (17.4, .62, 2.55, 3.75), (16.6, 1.18, 2.05, 4.35), (15.6, 1.68, 1.6, 5.0), (14.4, 2.1, 1.25, 5.6), (12.8, 2.42, 1.02, 5.98), (10.8, 2.58, .95, 6.1), (6, 2.6, .95, 6.1), (0, 2.6, .95, 6.1), (-6, 2.6, .95, 6.1), (-10, 2.6, 1.02, 6.1)]
    N = 36; hull = loft([(z, oval(w, a, b, N, 2.2 + 1.3 * max(0, min(1, (17 - z) / 4)))) for z, w, a, b in S], 'skin', 'hull', 60, True, False)
    # the lower third in grey, a band along the side
    me = hull.data; me.materials.append(MAT['belly']); me.materials.append(MAT['band'])
    for p in me.polygons: p.material_index = 1 if N * .6 <= p.index % N < N * .9 else 0
    T = [(-10, 2.6, 1.42, 6.1), (-12, 2.44, 2.1, 6.08), (-14, 2.1, 2.95, 6.02), (-16, 1.62, 3.72, 5.95), (-17.4, 1.2, 4.2, 5.86), (-19.2, .55, 4.8, 5.7), (-20.4, .12, 5.2, 5.5)]
    def arch2(w, a, b, n=22):  # an arch that is open below: from the left edge over the top to the right edge
        p = 3.5; y0 = a - .0855 * (b - a); cy, h = (y0 + b) / 2, (b - y0) / 2; t0 = -math.asin(((cy - a) / h) ** (p / 2)); return [(math.copysign(abs(math.cos(t)) ** (2 / p), math.cos(t)) * w, cy + math.copysign(abs(math.sin(t)) ** (2 / p), math.sin(t)) * h) for t in (t0 + (math.pi - 2 * t0) * i / (n - 1) for i in range(n))]
    loft([(z, arch2(w, a, b)) for z, w, a, b in T], 'skin', 'tail', 60, False, False); loft([(z, arch2(w - .1, a, b - .1)) for z, w, a, b in T], 'liner', 'tailin', 60, False, False, flip=True, fix=False)
    solid('under', [(1.2, 4.18, -17.35), (-1.2, 4.18, -17.35), (-.55, 4.78, -19.2), (.55, 4.78, -19.2), (0, 5.2, -20.4)], [(0, 1, 2, 3), (3, 2, 4)], 'belly')
    # joint between hull and tail: the frame of the opening
    for x in (-1, 1): box(x * 2.02, x * 2.52, 1.0, 1.62, -10.1, -9.7, 'belly')
    # wing with winglets, engines on pylons
    def foil(c, t, n=9): u = [.5 - .5 * math.cos(math.pi * i / (n - 1)) for i in range(n)]; y = lambda q: t * (1.48 * math.sqrt(q) - .63 * q - 1.76 * q * q + 1.42 * q ** 3 - .52 * q ** 4); return [((.32 - q) * c, y(q) * 1.15) for q in u] + [((.32 - q) * c, -y(q) * .7) for q in u[-2:0:-1]]
    for e in (-1, 1):
        s = [(0, 5.0, .62, 0, 6.18), (2.6, 5.0, .62, 0, 6.18), (6.4, 4.3, .5, -.5, 6.1), (12, 3.2, .34, -1.3, 5.86), (17, 2.2, .22, -2.0, 5.62)]; v = []; f = []; n = 16
        for x, c, t, dz, y in s: v += [(e * x, y + py, 1.6 + dz + pz) for pz, py in foil(c, t)]
        for i in range(len(s) - 1): f += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
        solid('wing', v, f + [tuple(range(4 * n, 5 * n))], 'skin', 50)
        solid('winglet', [(e * 17, 5.58, .2), (e * 17, 5.58, -1.6), (e * 17.7, 7.3, -1.9), (e * 17.7, 7.3, -1.0), (e * 17.06, 5.72, .2), (e * 17.06, 5.72, -1.6)], [(0, 1, 2, 3), (4, 3, 2, 5), (0, 3, 4), (1, 5, 2)], 'band')
        for x0, x1 in ((3.0, 7.6), (8.0, 13.6)): box(min(e * x0, e * x1), max(e * x0, e * x1), 5.62, 5.72, -2.1, -1.7, 'belly', .03)
        x = e * 6.1; R = [(4.9, .86), (5.05, 1.02), (4.6, 1.14), (3.2, 1.16), (1.9, .98), (1.1, .74)]; loft([(z, [(x + math.cos(t) * r, 4.35 + math.sin(t) * r) for t in (k / 28 * 2 * math.pi for k in range(28))]) for z, r in R], 'skin', 'nac', 60, True, False)
        loft([(z, [(x + math.cos(t) * r, 4.35 + math.sin(t) * r) for t in (k / 28 * 2 * math.pi for k in range(28))]) for z, r in ((4.9, .86), (4.2, .84))], 'steel', 'lip', 60, True, False, flip=True, fix=False); cyl(x, 4.35, 1.0, .5, 1.3, 'z', 'frame', 20, .66); cyl(x, 4.35, .2, .1, 1.0, 'z', 'dark', 12, .4); poly([(4.3, 5.3), (3.4, 6.1), (-.4, 6.0), (.4, 5.2), (1.6, 5.1)], 'x', x - .14, x + .14, 'skin', .05)
        a = empty('fan_l' if e > 0 else 'fan_r', x, 4.35, 4.2); cyl(0, 0, .1, .2, .5, 'z', 'white', 16, .02, parent=a); cyl(0, 0, -.12, .84, .04, 'z', 'dark', 28, parent=a)
        for k in range(18): t = k / 18 * 2 * math.pi; c, d = math.cos(t), math.sin(t); solid('bl', [(c * .18 - d * .03, d * .18 + c * .03, .06), (c * .18 + d * .03, d * .18 - c * .03, -.06), (c * .83 + d * .1, d * .83 - c * .1, -.08), (c * .83 - d * .06, d * .83 + c * .06, .1)], [(0, 1, 2, 3), (3, 2, 1, 0)], 'steel', 40, 0, a, fix=False)
        # the bulge for the wheels, and the wheels
        loft([(z, oval(w, a, b, 16)) for z, w, a, b in ((4.4, .1, 1.5, 1.7), (3.6, .5, .95, 2.1), (2, .74, .62, 2.45), (-2.6, .74, .62, 2.45), (-4.4, .5, .95, 2.1), (-5.6, .1, 1.5, 1.7))], 'belly', 'pod', 60)
        o = COL.objects[-1]; o.location = B(e * 2.72, 0, 0); g = empty('gear_l' if e > 0 else 'gear_r', e * 2.75, .58, -.4)
        for z in (-1.15, 1.15): cyl(-.22, 0, z, .56, .34, 'x', 'rubber', 26, bevel=.05, parent=g); cyl(.22, 0, z, .56, .34, 'x', 'rubber', 26, bevel=.05, parent=g); cyl(0, 0, z, .26, .86, 'x', 'steel', 16, parent=g)
        cyl(0, .5, 0, .11, 1.3, 'y', 'steel', 12, parent=g); box(-.08, .08, -.08, .08, -1.15, 1.15, 'frame', parent=g)
        box(e * 2.5 - .03, e * 2.5 + .03, 3.2, 3.55, -9, 13.2, 'band') if 0 else None
    g = empty('gear_n', 0, .44, 12.4); [cyl(x, 0, 0, .43, .24, 'x', 'rubber', 24, bevel=.04, parent=g) for x in (-.26, .26)]; cyl(0, .6, 0, .09, 1.4, 'y', 'steel', 12, parent=g); cyl(0, 0, 0, .12, .7, 'x', 'steel', 12, parent=g)
    # tail: fin and tailplane on top of it
    solid('fin', [(x, y, z) for x, y, z in [(.26, 5.9, -12.4), (.26, 5.7, -19.6), (.16, 11.6, -20.6), (.16, 11.6, -17.6), (-.26, 5.9, -12.4), (-.26, 5.7, -19.6), (-.16, 11.6, -20.6), (-.16, 11.6, -17.6), (0, 5.9, -11.6), (0, 11.6, -17.2)]], [(0, 3, 2, 1), (4, 5, 6, 7), (8, 9, 3, 0), (8, 4, 7, 9), (1, 2, 6, 5), (9, 7, 6, 2, 3)], 'band', 50)
    for e in (-1, 1): solid('tp', [(0, 11.75, -17.2), (0, 11.55, -17.0), (0, 11.65, -20.4), (e * 6.4, 11.62, -19.3), (e * 6.4, 11.54, -19.2), (e * 6.4, 11.56, -20.9)], [(0, 3, 4, 1), (0, 2, 5, 3), (1, 4, 5, 2), (3, 5, 4)], 'skin', 50)
    # windows of the cockpit: they lie on the nose
    for e in (-1, 1):
        for w in ([(.07, 4.62, 16.3), (.86, 4.56, 16.1), (.98, 5.16, 15.3), (.07, 5.26, 15.4)], [(.98, 4.54, 16.0), (1.56, 4.42, 15.4), (1.58, 5.02, 14.8), (1.1, 5.12, 15.2)], [(1.68, 4.38, 15.2), (2.0, 4.3, 14.5), (1.9, 4.98, 14.2), (1.68, 5.0, 14.7)]): decal(hull, [(e * x, y, z) for x, y, z in w], 'tint')
        for z in (5.5, 2.5, -.5, -3.5): cyl(e * 2.6, 3.95, z, .19, .06, 'x', 'tint', 14)
        solid('stripe', [(e * 2.615, 3.32, 11), (e * 2.615, 3.32, -10), (e * 2.6, 2.98, -10), (e * 2.6, 2.98, 11)], [(0, 1, 2, 3)], 'band'); cyl(e * 17.05, 5.66, -.4, .06, .12, 'y', 'tail' if e > 0 else 'screen', 8)
    # ---------- inside: floor with rollers, ribs, lamps, nets
    F = 1.55; box(-2.12, 2.12, F - .12, F, -10, 9.05, 'floor'); W = [(-2.12, F), (-2.16, 2.6), (-2.1, 3.6), (-1.8, 4.5), (-1.2, 5.02), (-.5, 5.2), (.5, 5.2), (1.2, 5.02), (1.8, 4.5), (2.1, 3.6), (2.16, 2.6), (2.12, F)]; loft([(z, W) for z in (9.05, 4, 0, -5, -10)], 'liner', 'hold', 30, False, False, flip=True, fix=False)
    for x in (-.62, .62): [box(x - .06, x + .06, F, F + .035, z, z + 1.7, 'steel') for z in (-9.8 + 2 * k for k in range(9))]
    for z in (-9.2 + 1.55 * k for k in range(12)): tube([(x * .985, y + (.02 if y < 5 else -.03), z) for x, y in W], .045, 'frame', 6)
    for z in (-8, -4.6, -1.2, 2.2, 5.6): box(-1.05, -.55, 5.02, 5.1, z - .6, z + .6, 'lamp', .02); box(.55, 1.05, 5.02, 5.1, z - .6, z + .6, 'lamp', .02)
    for x in (-.25, .25): tube([(x, 5.1, 8.9), (x, 5.1, -9.9)], .035, 'steel', 6)
    for z0 in (-3.2, -1.4, .4):  # folding seats on the right wall
        box(-2.1, -1.68, F + .42, F + .47, z0, z0 + 1.5, 'net', .01); [tube([(-2.1, F + .5 + k * .3, z0), (-2.1, F + .5 + k * .3, z0 + 1.5)], .015, 'net', 5) for k in range(4)]; [tube([(-1.72, F, z), (-1.72, F + .43, z)], .018, 'steel', 6) for z in (z0 + .1, z0 + 1.4)]
    # the wall to the cockpit, with a door
    for a, b, c, d in ((-2.15, -1.5, F, 5.2), (-.6, 2.15, F, 5.2), (-1.5, -.6, 3.72, 5.2)): box(a, b, c, d, 9.0, 9.12, 'panel')
    a = empty('door_c', -1.5, F, 9.06); box(0, .9, .02, 2.15, -.03, .03, 'frame', .01, a); box(.1, .8, 1.35, 1.8, -.035, .035, 'tint', 0, a); cyl(.8, 1.0, -.06, .03, .1, 'z', 'steel', 8, parent=a); box(-.52, -.36, F + 1.15, F + 1.45, 8.95, 9.0, 'screen')
    # the crew door on the right side
    for s, x in ((1, -2.63), (0, -2.12)): box(x - .02, x + .02, F, F + 2.0, 7.5, 8.5, 'frame'); 
    a = empty('door_r', -2.66, F, 8.5); box(-.05, .03, .05, 1.92, -.96, -.04, 'skin', .02, a); box(-.07, -.05, 1.2, 1.6, -.65, -.35, 'tint', 0, a); box(-.09, -.05, .85, .95, -.85, -.6, 'steel', 0, a)
    # the cockpit: two seats, panels, a wide window
    Y = 2.08; box(-1.62, 1.62, Y - .1, Y, 9.12, 15.2, 'floor'); [box(-1.5, -.6, F, F + .27 * (k + 1), 9.12 + k * .3, 9.42 + k * .3, 'floor') for k in range(2)]
    for x in (-1.66, 1.66): solid('cw', [(x, Y, 9.12), (x, Y, 14.4), (x * .92, 3.9, 14.6), (x * .8, 4.9, 13.6), (x * .8, 4.9, 9.12)], [(0, 1, 2, 3, 4)], 'liner', fix=False); solid('cw2', [(x, Y, 9.12), (x, Y, 14.4), (x * .92, 3.9, 14.6), (x * .8, 4.9, 13.6), (x * .8, 4.9, 9.12)], [(4, 3, 2, 1, 0)], 'liner', fix=False)
    box(-1.33, 1.33, 4.88, 4.95, 9.12, 13.9, 'panel'); box(-.7, .7, 4.7, 4.88, 11.6, 13.6, 'dark', .03); [box(-.6 + k * .16, -.52 + k * .16, 4.66, 4.7, 11.8 + (k % 3) * .5, 12.1 + (k % 3) * .5, ('screen', 'red', 'lamp')[k % 3]) for k in range(8)]
    solid('desk', [(-1.6, 2.5, 14.9), (1.6, 2.5, 14.9), (1.5, 3.42, 14.75), (-1.5, 3.42, 14.75), (1.4, 3.5, 15.5), (-1.4, 3.5, 15.5)], [(0, 1, 2, 3), (3, 2, 4, 5)], 'dark', fix=False); solid('desk2', [(-1.6, 2.5, 14.9), (1.6, 2.5, 14.9), (1.5, 3.42, 14.75), (-1.5, 3.42, 14.75), (1.4, 3.5, 15.5), (-1.4, 3.5, 15.5)], [(3, 2, 1, 0), (5, 4, 2, 3)], 'dark', fix=False)
    [tube([(x, 3.46, 15.42), (x * .82, 4.93, 13.88)], .045, 'dark') for x in (-1.5, -.74, 0, .74, 1.5)]; tube([(-1.52, 3.5, 15.4), (1.52, 3.5, 15.4)], .05, 'dark'); tube([(-1.24, 4.92, 13.9), (1.24, 4.92, 13.9)], .06, 'dark'); box(-1.62, 1.62, Y - .1, 2.56, 14.86, 14.9, 'dark')
    for x in (-1.2, -.72, .72, 1.2, -.2, .2): box(x - .2, x + .2, 2.95, 3.32, 14.74, 14.8, 'screen', .01)
    for e in (-1, 1):
        x = e * .55; box(x - .27, x + .27, 2.42, 2.54, 13.05, 13.6, 'dark', .05); box(x - .26, x + .26, 2.5, 3.35, 12.95, 13.1, 'dark', .05); box(x - .15, x + .15, 3.38, 3.6, 12.97, 13.09, 'dark', .04); cyl(x, 2.25, 13.3, .08, .36, 'y', 'steel', 10); a = empty('yoke_l' if e > 0 else 'yoke_r', x, 3.0, 14.2); tube([(-.17, .1, 0), (-.17, -.05, 0), (-.08, -.1, 0), (.08, -.1, 0), (.17, -.05, 0), (.17, .1, 0)], .02, 'rubber', 7, a); tube([(0, -.1, 0), (0, -.45, .35)], .025, 'dark', 7, a)
    box(-.17, .17, Y, 2.75, 13.4, 14.8, 'dark', .03); [box(-.1 + k * .1, -.06 + k * .1, 2.75, 2.98, 13.9, 13.96, 'steel') for k in range(3)]; box(.95, 1.55, Y + .4, Y + .5, 10.2, 11.8, 'net', .03); box(1.5, 1.6, Y + .5, Y + 1.1, 10.2, 11.8, 'net', .03)
    # ---------- the freight: two containers, the armoured one with the stone, parachutes
    def uld(z0, z1, open_=0, x0=.08, x1=2.0):
        c = [(x0, F + .06), (x1 - .34, F + .06), (x1, F + .5), (x1, F + 2.05), (x0, F + 2.05)]
        if not open_: poly(c, 'z', z0, z1, 'alu', .03)
        else:
            box(x0, x1 - .1, F + .06, F + .12, z0, z1, 'alu'); box(x1 - .05, x1, F + .1, F + 2.05, z0, z1, 'alu'); box(x0, x1, F + 2.0, F + 2.05, z0, z1, 'alu'); box(x0, x1, F + .1, F + 2.05, z1 - .05, z1, 'alu'); box(x0, x0 + .04, F + .1, F + 2.05, z0, z1, 'alu'); a = empty('lid_a', x0, F + .1, z0); box(0, x1 - x0, 0, 1.9, -.03, .02, 'cloth', 0, a); box(x0 + .5, x1 - .2, F + .12, F + .7, z1 - .75, z1 - .1, 'crate', .02)
        for z in (z0 + .02, z1 - .02): tube([(p[0], p[1], z) for p in c + c[:1]], .035, 'steel', 6)
        for k in range(3): z = z0 + (k + 1) * (z1 - z0) / 4; box(x0 - .02, x0, F + .1, F + 2.0, z - .03, z + .03, 'steel')
    uld(-.7, 1.35, 1); uld(1.75, 3.8)
    z0, z1 = 6.05, 8.35; box(-.05, 2.0, F + .04, F + .2, z0, z1, 'safe', .02); box(-.05, 2.0, F + 2.15, F + 2.3, z0, z1, 'safe', .02); box(-.05, .1, F + .2, F + 2.15, z0, z1, 'safe'); box(1.85, 2.0, F + .2, F + 2.15, z0, z1, 'safe'); box(-.05, 2.0, F + .2, F + 2.15, z1 - .12, z1, 'safe'); box(.1, 1.85, F + .95, F + 1.0, z0 + .4, z1 - .12, 'steel'); box(.12, 1.83, F + 2.08, F + 2.14, z0 + .5, z0 + .6, 'lamp')
    [box(-.09, -.05, F + .25, F + 2.1, z - .05, z + .05, 'yellow') for z in (6.5, 7.2, 7.9)]
    a = empty('vault_door', 1.9, F + .2, z0); box(-1.85, 0, 0, 1.95, -.16, .02, 'safe', .03, a); box(-1.78, -.08, .08, 1.87, -.2, -.16, 'frame', .02, a); [cyl(-.12, y, -.2, .05, .22, 'y', 'steel', 10, parent=a) for y in (.35, 1.6)]; [box(-1.8, -1.6, y, y + .12, -.24, -.18, 'steel', .02, a) for y in (.4, .95, 1.5)]
    d = empty('dial', .95, F + 1.2, z0 - .24); cyl(0, 0, 0, .26, .07, 'z', 'steel', 32, bevel=.012, parent=d); cyl(0, 0, -.05, .1, .1, 'z', 'dark', 20, parent=d); [box(-.012, .012, .19, .25, -.045, -.03, 'white', 0, d) if k == 0 else cyl(math.sin(k * .5236) * .22, math.cos(k * .5236) * .22, -.04, .01, .02, 'z', 'dark', 6, parent=d) for k in range(12)]
    box(1.55, 2.06, F + .5, F + 2.1, -9.0, -6.9, 'frame', .02); 
    for k in range(5): z = -8.8 + k * .42; box(1.3, 1.56, F + .95, F + 1.5, z, z + .32, 'net', .06); box(1.26, 1.3, F + 1.0, F + 1.45, z + .06, z + .1, 'dark'); box(1.26, 1.3, F + 1.0, F + 1.45, z + .22, z + .26, 'dark')
    box(-2.1, -1.98, F + 1.0, F + 1.6, -9.75, -9.3, 'yellow', .02); cyl(-1.95, F + 1.42, -9.52, .05, .06, 'x', 'red', 12); cyl(-1.95, F + 1.2, -9.52, .05, .06, 'x', 'screen', 12)
    # the ramp
    r = empty('ramp', 0, F - .02, -10.0); box(-2.02, 2.02, -.16, 0, -6.6, 0, 'floor', .02, r); [box(x - .05, x + .05, 0, .03, -6.5, -.1, 'steel', 0, r) for x in (-1.3, -.62, .62, 1.3)]; [box(-1.9, 1.9, 0, .035, -.8 - k * .75, -.74 - k * .75, 'yellow' if k == 7 else 'frame', 0, r) for k in range(8)]; box(-2.0, 2.0, -.2, -.16, -6.6, 0, 'belly', 0, r)
    k = save('freighter'); [setattr(m, 'use_backface_culling', False) for m in MAT.values()]; return k

# ---------- a dune buggy: tubes, big tyres, four seats
def buggy():
    start('buggy'); fr = [(.5, .42, 1.35), (.5, .42, -1.45)]
    box(-.52, .52, .36, .43, -1.5, 1.3, 'dark', .02); loft([(z, [(w, y0), (w, y1 - .08), (w - .1, y1), (-w + .1, y1), (-w, y1 - .08), (-w, y0)]) for z, w, y0, y1 in ((1.72, .26, .5, .66), (1.45, .4, .42, .78), (1.0, .47, .4, .9), (.62, .5, .4, .98))], 'Paint', 'nose', 50); loft([(z, [(w, .4), (w, h), (w - .05, h + .03), (-w + .05, h + .03), (-w, h), (-w, .4)]) for z, w, h in ((.62, .52, .62), (-.3, .56, .56), (-1.1, .52, .66))], 'Paint', 'tub', 40, True, False)
    for e in (-1, 1):
        tube([(e * .47, .92, .66), (e * .53, 1.58, .06), (e * .53, 1.62, -.42), (e * .5, 1.5, -.95), (e * .42, .95, -1.55), (e * .4, .5, -1.6)], .03, 'dark'); tube([(e * .55, .42, -.32), (e * .55, 1.0, -.36), (e * .53, 1.61, -.42)], .03, 'dark'); tube([(e * .56, .78, .62), (e * .6, .8, -.3), (e * .54, .9, -1.2), (e * .42, .95, -1.55)], .026, 'dark'); tube([(e * .55, .95, -.36), (e * .5, 1.5, -.95)], .022, 'dark')
        for z, zz in ((1.12, .95), (-1.15, -1.0)): [tube([(e * .4, y, zz + d), (e * .72, .43, z)], .022, 'steel', 6) for y in (.4, .58) for d in (-.16, .16)]; tube([(e * .66, .46, z), (e * .46, .98 if z > 0 else 1.02, z - .12)], .045, 'yellow', 8); tube([(e * .66, .46, z), (e * .46, .98 if z > 0 else 1.02, z - .12)], .062, 'steel', 6) if 0 else None
        loft([(z, [(e * .56 + e * .02, y), (e * 1.0, y - .02), (e * 1.0, y + .02), (e * .56 + e * .02, y + .04)]) for z, y in ((1.55, .8), (1.3, .93), (1.0, .93), (.72, .8))], 'Paint', 'mud', 50); cyl(e * .33, .7, 1.62, .1, .09, 'z', 'dark', 18); cyl(e * .33, .7, 1.67, .082, .02, 'z', 'head', 18); box(e * .3 - .07, e * .3 + .07, .78, .85, -1.62, -1.58, 'tail', .01); tube([(e * .3, .42, 1.7), (e * .3, .62, 1.86), (e * .1, .66, 1.88)], .025, 'dark')
        for x, y, z in ((e * .38 * .72, .5, .0), (e * .27, .6, -.86)): box(x - .2, x + .2, y - .1, y, z - .02, z + .42, 'rubber', .05); o = box(x - .2, x + .2, y - .04, y + .62, z - .12, z, 'rubber', .05); box(x - .12, x + .12, y + .6, y + .78, z - .13, z - .03, 'rubber', .04); [box(x + q - .025, x + q + .025, y + .02, y + .6, z, z + .012, 'red') for q in (-.09, .09)]
    for z, y, w in ((.06, 1.58, .53), (-.42, 1.62, .53), (-.95, 1.5, .5), (.66, .92, .47), (-1.55, .95, .42)): tube([(-w, y, z), (w, y, z)], .028, 'dark')
    tube([(-.3, .62, 1.88), (.3, .62, 1.88)], .028, 'dark'); solid('scr', [(-.45, .96, .64), (.45, .96, .64), (.5, 1.54, .1), (-.5, 1.54, .1)], [(0, 1, 2, 3), (3, 2, 1, 0)], 'glass', fix=False); box(-.48, .48, 1.62, 1.65, -.5, .04, 'Paint', .01)
    for k in range(4): x = -.33 + k * .22; cyl(x, 1.72, .1, .07, .07, 'z', 'dark', 14); cyl(x, 1.72, .14, .058, .02, 'z', 'head', 14)
    box(-.3, .3, .5, .85, -1.5, -1.12, 'frame', .04); cyl(0, .92, -1.3, .13, .1, 'y', 'dark', 16); [tube([(e * .2, .7, -1.4), (e * .3, .72, -1.62), (e * .32, 1.0, -1.74)], .035, 'steel', 8) for e in (-1, 1)]; tube([(-.12, 1.3, -1.0), (-.12, 2.35, -1.25)], .008, 'dark', 5); solid('fl', [(-.12, 2.3, -1.24), (-.12, 2.1, -1.2), (-.12, 2.16, -1.58)], [(0, 1, 2), (2, 1, 0)], 'orange', fix=False)
    box(.02, .56, .92, .96, .5, .68, 'dark', .02); N = 20; tube([(.28 + math.cos(k / N * 6.2832) * .15, .97 + math.sin(k / N * 6.2832) * .13, .46 - math.sin(k / N * 6.2832) * .07) for k in range(N + 1)], .016, 'rubber', 6); tube([(.28, .97, .46), (.28, .88, .62)], .02, 'dark', 6)
    wheel('wheel_fl', 1, .82, .43, 1.12, .41, .13, 'steel', 1); wheel('wheel_fr', 2, -.82, .43, 1.12, .41, .13, 'steel', 1); wheel('wheel_rl', 3, .84, .45, -1.15, .45, .17, 'steel', 1); wheel('wheel_rr', 4, -.84, .45, -1.15, .45, .17, 'steel', 1); return save('buggy')
def tug():
    start('tug'); box(-.72, .72, .3, .62, -1.5, 1.45, 'Paint', .06); box(-.62, .62, .6, 1.0, .35, 1.4, 'Paint', .08); box(-.72, .72, .6, .8, -1.5, -.95, 'Paint', .05); box(-.7, .7, .28, .4, -1.62, -1.45, 'dark', .02); box(-.74, .74, .28, .5, 1.42, 1.55, 'dark', .04); [cyl(e * .45, .8, 1.41, .09, .04, 'z', 'head', 16) for e in (-1, 1)]; [box(e * .5 - .08, e * .5 + .08, .66, .74, -1.53, -1.5, 'tail') for e in (-1, 1)]
    box(-.24, .24, .62, .76, -.6, -.15, 'dark', .05); box(-.24, .24, .7, 1.2, -.72, -.58, 'dark', .05); tube([(0, .98, .32), (0, 1.1, .12)], .025, 'dark'); tube([(math.cos(k / 16 * 6.2832) * .18, 1.12 + math.sin(k / 16 * 6.2832) * .1, .1 - math.sin(k / 16 * 6.2832) * .14) for k in range(17)], .017, 'rubber', 6); [tube([(e * .62, .6, -1.2), (e * .6, 1.72, -1.1), (e * .6, 1.72, .5), (e * .6, 1.0, .75)], .025, 'dark') for e in (-1, 1)]; box(-.66, .66, 1.72, 1.77, -1.2, .6, 'Paint', .02); cyl(0, 1.84, -.3, .07, .12, 'y', 'lamp', 12); [box(-.7 + k * .28, -.56 + k * .28, .32, .6, -1.505, -1.495, 'dark') for k in range(5)]
    for n, k, x, z in (('fl', 1, .66, .95), ('fr', 2, -.66, .95), ('rl', 3, .66, -.95), ('rr', 4, -.66, -.95)): wheel('wheel_' + n, k, x, .36, z, .36, .13, 'white')
    return save('tug')
# ---------- what stands on the apron. Every group has its own zero point; the game takes them out one by one
def apron_kit():
    start('apron_kit'); g = lambda n: empty('k_' + n); P = lambda *a, **k: box(*a, parent=p, **k); T = lambda q, rr, m, s=6: tube(q, rr, m, s, p); C = lambda *a, **k: cyl(*a, parent=p, **k)
    def tyre(x, z, rr=.3, w=.2): C(x, rr, z, rr, w, 'x', 'rubber', 18); C(x, rr, z, rr * .5, w + .02, 'x', 'white', 12)
    # a container for aircraft, and a low trailer that carries one
    def uld(y, z0=-1.0, z1=1.0, m='alu'): poly([(-1.0, y), (.66, y), (1.0, y + .45), (1.0, y + 2.0), (-1.0, y + 2.0)], 'z', z0, z1, m, .03, parent=p); [T([(a, b, z) for a, b in ((-1.0, y), (.66, y), (1.0, y + .45), (1.0, y + 2.0), (-1.0, y + 2.0), (-1.0, y))], .035, 'steel') for z in (z0, z1)]; [P(-1.02, -1.0, y + .05, y + 1.95, z - .03, z + .03, 'steel') for z in (-.5, 0, .5)]; P(-1.03, -1.0, y + 1.0, y + 1.4, -.42, .42, 'orange')
    p = g('uld'); uld(0); p = g('dolly'); P(-1.1, 1.1, .46, .56, -1.35, 1.35, 'frame', bevel=.02); [tyre(e * .8, z, .24, .16) for e in (-1, 1) for z in (-.95, .95)]; [C(0, .59, -1.2 + k * .3, .05, 2.0, 'x', 'steel', 8) for k in range(9)]; T([(0, .45, 1.3), (0, .4, 2.3)], .04, 'dark'); uld(.66)
    p = g('open'); uld2 = 0; P(-1.1, 1.1, .46, .56, -1.35, 1.35, 'frame', bevel=.02); [tyre(e * .8, z, .24, .16) for e in (-1, 1) for z in (-.95, .95)]; P(-1.0, .95, .66, .72, -1, 1, 'alu'); P(.95, 1.0, .72, 2.66, -1, 1, 'alu'); P(-1.0, 1.0, 2.61, 2.66, -1, 1, 'alu'); P(-1.0, 1.0, .72, 2.66, .95, 1, 'alu'); P(-1.0, 1.0, .72, 2.66, -1, -.95, 'alu'); P(-1.0, -.97, 1.5, 2.62, -1, .1, 'cloth'); P(.1, .8, .72, 1.4, .2, .9, 'crate', bevel=.02)
    # the lift that brings freight up to a door
    p = g('loader'); P(-1.5, 1.5, .5, .8, -4, 4, 'yellow', bevel=.05); [tyre(e * 1.25, z, .42, .3) for e in (-1, 1) for z in (-2.9, 2.9)]; P(-1.45, 1.45, 1.36, 1.5, -3.6, 2.2, 'frame', bevel=.02); [C(0, 1.53, -3.4 + k * .4, .05, 2.6, 'x', 'steel', 8) for k in range(14)]; [T([(e * 1.2, .8, -2.6), (e * 1.2, 1.36, 1.4)], .07, 'dark') for e in (-1, 1)]; [T([(e * 1.2, .8, 1.4), (e * 1.2, 1.36, -2.6)], .07, 'dark') for e in (-1, 1)]; P(-1.6, -.5, .8, 2.7, 2.5, 3.9, 'yellow', bevel=.06); P(-1.5, -.6, 1.7, 2.5, 3.88, 3.92, 'tint'); P(-1.62, -1.59, 1.7, 2.5, 2.7, 3.7, 'tint'); C(-1.05, 2.8, 3.2, .08, .14, 'y', 'lamp', 10); [T([(e * 1.45, 1.5, -3.5), (e * 1.45, 2.5, -3.5), (e * 1.45, 2.5, 2.1), (e * 1.45, 1.5, 2.1)], .025, 'white') for e in (-1, 1)]
    # a truck with fuel
    p = g('fuel'); P(-1.15, 1.15, .55, .85, -4.2, 4.2, 'dark', bevel=.03); [tyre(e * 1.0, z, .5, .32) for e in (-1, 1) for z in (-3.0, -1.8, 3.0)]; loft([(z, [(q[0], q[1]) for q in oval(1.2 * k, 1.0 + (1 - k) * .9, 2.8 - (1 - k) * .9, 24)]) for z, k in ((-4.2, .8), (-4.0, 1), (1.4, 1), (1.6, .8))], 'white', 'tank', 60, parent=p); [P(-1.22, 1.22, 1.75, 1.95, -3.9, 1.3, 'orange')]; P(-1.15, 1.15, .85, 2.75, 2.0, 4.2, 'white', bevel=.12); P(-1.0, 1.0, 1.75, 2.5, 4.18, 4.23, 'tint', bevel=.02); [P(e * 1.13 - .03, e * 1.13 + .03, 1.75, 2.45, 2.7, 3.8, 'tint') for e in (-1, 1)]; [C(e * .8, 1.05, 4.2, .12, .06, 'z', 'head', 14) for e in (-1, 1)]; C(0, 2.85, 3.0, .08, .16, 'y', 'lamp', 10)
    p = g('stairs'); [P(-.6, .6, .2 + k * .19, .24 + k * .19, -1.0 + k * .26, -.72 + k * .26, 'steel') for k in range(8)]; [T([(e * .62, .25, -1.0), (e * .62, 1.68, 1.1)], .05, 'white') for e in (-1, 1)]; [T([(e * .62, .3, -1.0), (e * .62, 1.2, -1.0), (e * .62, 2.65, 1.1), (e * .62, 1.6, 1.1)], .025, 'steel') for e in (-1, 1)]; [tyre(e * .7, z, .16, .1) for e in (-1, 1) for z in (-.7, 1.1)]
    p = g('cone'); C(0, .03, 0, .2, .05, 'y', 'dark', 4); C(0, .33, 0, .15, .56, 'y', 'orange', 16, .03); C(0, .37, 0, .105, .12, 'y', 'white', 16, .08)
    p = g('barrier'); P(-6, 6, .75, 1.05, -.1, .1, 'white', bevel=.03); [P(-5.8 + k * 2, -4.8 + k * 2, .74, 1.06, -.105, .105, 'red') for k in range(6)]; P(-6, 6, .1, .5, -.09, .09, 'steel', bevel=.02); [P(-5.6 + k * 1.4 - .03, -5.6 + k * 1.4 + .03, .1, .9, -.05, .05, 'steel') for k in range(9)]; [C(x, 1.2, 0, .08, .16, 'y', 'tail', 12) for x in (-5.8, 0, 5.8)]
    # parachutes: a round one for freight and a wing for people. The zero point is where the load hangs
    p = g('chute'); n = 20; v = []; ring = [(0, 9.4), (1.6, 9.15), (3.1, 8.4), (4.3, 7.2), (4.9, 5.9), (4.75, 5.1)]
    for m, odd in (('orange', 0), ('white', 1)):
        v = []; f = []
        for k in range(n):
            if k % 2 != odd: continue
            for i in range(len(ring) - 1):
                b = len(v); q = [(ring[i][0], ring[i][1], k), (ring[i + 1][0], ring[i + 1][1], k), (ring[i + 1][0], ring[i + 1][1], k + 1), (ring[i][0], ring[i][1], k + 1)]; v += [(math.cos(a / n * 6.2832) * rr, y, math.sin(a / n * 6.2832) * rr) for rr, y, a in q]; f += [(b, b + 1, b + 2, b + 3), (b + 3, b + 2, b + 1, b)]
        solid('gore', v, f, m, 60, 0, p, fix=False)
    [T([(math.cos(k / 10 * 6.2832) * 4.75, 5.1, math.sin(k / 10 * 6.2832) * 4.75), (0, .3, 0)], .012, 'white', 3) for k in range(10)]
    p = g('wing'); X = [-3.6 + i * .6 for i in range(13)]; Y = lambda x: 5.4 - .075 * x * x
    for m, odd in (('orange', 0), ('white', 1)):
        v = []; f = []
        for i in range(12):
            if i % 2 != odd: continue
            b = len(v); a, c = X[i], X[i + 1]; pr = [(1.25, .02), (.9, .3), (.2, .32), (-1.25, 0), (.2, -.04), (.9, -.05)]; v += [(x, Y(x) + y, z) for x in (a, c) for z, y in pr]; f += [(b + j, b + (j + 1) % 6, b + 6 + (j + 1) % 6, b + 6 + j) for j in range(6)]; f += [(b + 6 + j, b + 6 + (j + 1) % 6, b + (j + 1) % 6, b + j) for j in range(6)]
        solid('cell', v, f, m, 40, 0, p, fix=False)
    [T([(x, Y(x), z), (math.copysign(.22, x), 1.5, 0)], .008, 'white', 3) for x in (-3.4, -2.2, -1, 1, 2.2, 3.4) for z in (.9, -.9)]
    p = g('vest'); n = 18
    for m, y0, y1, k in (('orange', -.2, .02, 1), ('white', .02, .07, 1.012), ('orange', .07, .24, 1), ('white', -.13, -.09, 1.012)):
        v = [(math.cos(i / n * 6.2832) * .205 * k * (1 if y < .15 else .9), y, math.sin(i / n * 6.2832) * .15 * k) for y in (y0, y1) for i in range(n)]; f = [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]; solid('v', v, f + [q[::-1] for q in f], m, 60, 0, p, fix=False)
    p = g('rack'); [P(x - .04, x + .04, 0, 4.6, z - .04, z + .04, 'orange') for x in (-.55, .55) for z in (-3, 0, 3)]; [P(-.6, .6, y, y + .08, -3.05, 3.05, 'steel') for y in (.3, 1.75, 3.2)]; R = [((i * 7 + j * 5) % 11) / 11 for j in range(3) for i in range(5)]; [P(-.5, .5, y + .08, y + .5 + R[j * 5 + i] * .8, -2.85 + i * 1.18, -1.85 + i * 1.18, ('crate', 'cloth', 'alu', 'net')[(i + j) % 4], bevel=.02) for j, y in enumerate((.3, 1.75, 3.2)) for i in range(5)]
    # the freight terminal: open towards the apron (+x), offices at one end, lockers at the other
    p = g('terminal'); x0, x1, z0, z1 = -17, 17, -42, 42; P(x0 - .15, x0, 0, 8.6, z0, z1, 'metal'); [P(x0, x1, 0, 8.8, z - .15, z + .15, 'metal') for z in (z0, z1)]; solid('roof', [(x0 - .6, 8.6, z0 - .6), (x1 + 3.4, 10.2, z0 - .6), (x1 + 3.4, 10.2, z1 + .6), (x0 - .6, 8.6, z1 + .6), (x0 - .6, 8.9, z0 - .6), (x1 + 3.4, 10.5, z0 - .6), (x1 + 3.4, 10.5, z1 + .6), (x0 - .6, 8.9, z1 + .6)], [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], 'metal', parent=p)
    P(x0, x1, -.05, .02, z0, z1, 'concrete'); [P(x1 - .3, x1 + .1, 0, 9.7, z - .2, z + .2, 'frame') for z in range(-42, 43, 12)]; [P(-.2, .2, 0, 9.0, z - .2, z + .2, 'frame') for z in range(-30, 31, 12)]; [T([(x0, 8.4, z), (x1 + 3, 10.0, z)], .12, 'frame', 6) for z in range(-42, 43, 6)]; P(x1 - .1, x1 + .15, 7.6, 9.6, -42, 42, 'band'); [P(x - .5, x + .5, 7.6, 7.75, z - .14, z + .14, 'lamp') for x in (-11, -3, 5, 13) for z in range(-36, 37, 12)]
    [P(x1 + .15, x1 + .2, 8.0 + 0, 9.2, z, z + .28, 'white') for z in ()]; [P(x1 + .16, x1 + .2, 5.4, 7.0, z - 2.6, z + 2.6, 'yellow', bevel=.02) for z in (-36, -12, 12, 36)]; [P(x1 + .2, x1 + .22, 5.7, 6.7, z - .25, z + .25, 'dark') for z in (-36, -12, 12, 36)]
    P(-17, -6, 0, 3.3, 27.9, 28.1, 'panel'); P(-6.1, -5.9, 0, 1.1, 28, 42, 'panel'); P(-6.1, -5.9, 2.4, 3.3, 28, 42, 'panel'); P(-6.05, -5.95, 1.1, 2.4, 28, 36.6, 'glass'); P(-6.1, -5.9, 1.1, 2.4, 38.0, 42, 'panel'); P(-17, -5.9, 3.3, 3.45, 27.9, 42, 'panel'); P(-13, -12.2, 0, .78, 31, 38, 'frame', bevel=.02); [P(-13.05, -12.98, .95, 1.5, 31.4 + k * 1.3, 32.4 + k * 1.3, 'dark') or P(-12.98, -12.95, 1.0, 1.46, 31.45 + k * 1.3, 32.35 + k * 1.3, 'screen') for k in range(5)]; [P(-11, -10.5, .4, .5, 32 + k * 2.2, 32.5 + k * 2.2, 'dark', bevel=.04) or P(-10.6, -10.5, .5, 1.1, 32 + k * 2.2, 32.5 + k * 2.2, 'dark', bevel=.04) for k in range(3)]; P(-9, -7, 3.1, 3.2, 33, 36, 'lamp')
    P(-17, -8, 0, 3.0, -30.1, -29.9, 'panel'); P(-8.1, -7.9, 0, 3.0, -42, -36.5, 'panel'); P(-8.1, -7.9, 2.3, 3.0, -36.5, -34.8, 'panel'); P(-8.1, -7.9, 0, 3.0, -34.8, -30, 'panel'); P(-17, -7.9, 3.0, 3.12, -42, -29.9, 'panel'); [P(-16.9, -16.4, .1, 2.0, -41.6 + k * .7, -40.95 + k * .7, 'frame' if k % 2 else 'panel', bevel=.015) for k in range(16)]; [P(-13.4, -12.9, .38, .45, -40 + k * 4, -37.4 + k * 4, 'crate') for k in range(2)]; [P(-8.35, -8.12, 1.1, 1.7, -41.4 + k * .8, -41.0 + k * .8, 'orange', bevel=.04) for k in range(5)]; P(-13, -11, 2.85, 2.95, -37, -34, 'lamp')
    P(2, 4.4, .55, .7, -12, 12, 'dark'); [P(2.0, 4.4, .1, .55, z - .1, z + .1, 'frame') for z in (-11, -5.5, 0, 5.5, 11)]; P(1.6, 4.8, .3, 2.6, -2.2, 2.2, 'white', bevel=.1); P(2.1, 4.3, .72, 1.9, -2.24, -2.18, 'dark'); P(2.1, 4.3, .72, 1.9, 2.18, 2.24, 'dark'); P(4.79, 4.83, 1.6, 2.2, -.7, .7, 'screen'); return save('apron_kit')

if __name__ == '__main__':  # python3 tools/vehicles/build_month5.py, or run the text inside Blender: the models go to public/assets/models/vehicles
    for n in ('freighter', 'buggy', 'tug', 'apron_kit'):
        k = globals()[n](); here = globals().get('__file__') or bpy.path.abspath('//x'); p = os.path.join(os.path.dirname(os.path.abspath(here)), '..', '..', 'public', 'assets', 'models', 'vehicles', n + '.glb'); open(p, 'wb').write(OUT[n]); print(n, k, 'faces', round(len(OUT[n]) / 1e6, 2), 'MB')
