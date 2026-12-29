# A car body as one smooth skin. A small cage of points is laid over the car, the way car designers do it, and then rounded.
# Axes match the game: x left, y up, z forward. Lengths are metres. Runs inside Blender's Python (pip install bpy).
import bpy, bmesh, math
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from kit import B, MAT, objs, add, box, tube, cyl
inv = lambda v: (v.x, v.z, -v.y)  # back from Blender's axes to ours
def curve(l):  # a soft line through [(z, value), ...]; z falls from the nose to the tail
    l = sorted(l); n = len(l); d = [(l[i + 1][1] - l[i][1]) / (l[i + 1][0] - l[i][0]) for i in range(n - 1)]; m = [d[0]] + [0 if d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]) for i in range(1, n - 1)] + [d[-1]]
    def f(z):
        if z <= l[0][0]: return l[0][1]
        if z >= l[-1][0]: return l[-1][1]
        i = next(k for k in range(n - 1) if z <= l[k + 1][0]); h = l[i + 1][0] - l[i][0]; t = (z - l[i][0]) / h; return (2 * t ** 3 - 3 * t * t + 1) * l[i][1] + (t ** 3 - 2 * t * t + t) * h * m[i] + (-2 * t ** 3 + 3 * t * t) * l[i + 1][1] + (t ** 3 - t * t) * h * m[i + 1]
    return f
# The rows of the cage, from the sill up: 0 under the floor, 1 sill, 2 lower door, 3 widest line, 4 crease, 5 shoulder, 6 belt, 7 foot of the glass, 8 top of the glass, 9 edge of the roof, 10 and 11 across, 12 the middle.
R = 13
class Skin:
    def __init__(s, d):
        s.d = d; s.P = []; s.F = []; s.M = []; s.crease = {}; s.seam = set(); s.build()
    def v(s, x, y, z): s.P.append((x, y, z)); return len(s.P) - 1
    def build(s):
        d = s.d; W, bot, belt, roof, top = d['wide'], d['low'], d['belt'], d['roof'], d['top']; S = d['sections']; s.rows = []
        for q in S:
            z = q['z']; w = W(z); b = belt(z); lo = bot(z); k = q['kind']; mid = lo + (b - lo) * d.get('waist', .52); cr = b - d.get('crease', .15)
            r = [(w * .80, lo + .02, z), (w * .955, lo, z), (w * .985, lo + .13, z), (w, mid, z), (w * d.get('w4', .985), cr, z), (w * d.get('w5', .95), b - .02, z), (w * d.get('w6', .905), b + .006, z)]
            if k == 'low':  # bonnet or boot
                c = top(z); e = w * d.get('w6', .905); r += [(e - .035, b + (c - b) * .20 + .006, z), (e - .075, b + (c - b) * .34 + .006, z), (e - .12, b + (c - b) * .48, z), (w * .52, b + (c - b) * .84, z), (w * .27, c - .004, z), (0, c, z)]
            elif k == 'foot':  # where the pillars stand: the glass corners sit close together here
                zc = q['zc']; c = top(zc); e = w * d.get('w6', .905); g = 1 if zc > z else -1; r += [(e - .015, b + .022, z - g * .01), (e - .032, b + .034, z + g * .005), (e - .085, b + .036, z + g * .035), (w * .56, c + (b - c) * .10, z + (zc - z) * .62), (w * .29, c, z + (zc - z) * .90), (0, c + .004, zc)]
            else:  # cabin: the glass leans in, the roof is slightly round
                zt = q.get('zt', z); zg = q.get('zg', z + (zt - z) * .84); h = roof(zt); hw = d['roofw'](zt); e = w * d.get('w6', .905); f = q.get('lift', 0); r += [(e - .012, b + .03, z + (zg - z) * .06), (hw + .035, h - .115 - f, zg), (hw - .045, h - .042 - f * .6, zt + (zg - zt) * .22), (hw * .64, h - .010, q.get('zm', zt) * .6 + zt * .4), (hw * .33, h, q.get('zm', zt) * .92 + zt * .08), (0, h + .004, q.get('zm', zt))]
            s.rows.append([s.v(*p) for p in r])
        n = len(S)
        for i in range(n - 1):
            for j in range(R - 1): s.F.append((s.rows[i][j], s.rows[i][j + 1], s.rows[i + 1][j + 1], s.rows[i + 1][j])); s.M.append(s.what(i, j))
        for e, i in ((1, 0), (-1, n - 1)): s.end(e, i)
        for i, j0, j1 in d['seams']:  # gaps between doors, bonnet and boot: along section i from row j0 to j1
            for j in range(j0, j1): s.seam.add((s.rows[i][j], s.rows[i][j + 1]))
        for j, i0, i1 in d['lines']:
            for i in range(i0, i1): s.seam.add((s.rows[i][j], s.rows[i + 1][j]))
        for j, i0, i1, k in d['creases']:
            for i in range(i0, i1): s.crease[(s.rows[i][j], s.rows[i + 1][j])] = k
        for i, j0, j1, k in d.get('ribs', []):
            for j in range(j0, j1): s.crease[(s.rows[i][j], s.rows[i][j + 1])] = k
    def what(s, i, j):
        for m, i0, i1, j0, j1 in s.d['glass']:
            if i0 <= i < i1 and j0 <= j < j1: return m
        return 'Paint'
    def end(s, e, i):  # nose (e 1) or tail (e -1): rows 1 to 6 on the left edge, 6 to 12 along the top
        d = s.d['nose' if e > 0 else 'tail']; L = s.rows[i]; g = [[None] * 7 for _ in range(6)]
        for r in range(6): g[r][0] = L[r + 1]
        for c in range(7): g[5][c] = L[6 + c]
        w0 = s.P[L[3]][0]
        for r in range(5):
            for c in range(1, 7): x = s.P[L[6 + c]][0] * d.get('spread', [1, 1, 1, 1, 1])[r]; y = s.P[L[r + 1]][1] * (1 - c / 6 * .0) + d.get('dip', 0) * (c / 6) * (r == 4); t = 1 - (x / w0) ** 2; z = s.P[L[r + 1]][2] + e * d['bulge'][r] * t ** d.get('round', .62); g[r][c] = s.v(x, y, z)
        for c in range(1, 7): p = s.P[g[5][c]]; t = 1 - (p[0] / w0) ** 2; s.P[g[5][c]] = (p[0], p[1], p[2] + e * d['bulge'][5] * max(0, t) ** .62)
        for r in range(5):
            for c in range(6): f = (g[r][c], g[r][c + 1], g[r + 1][c + 1], g[r + 1][c]); s.F.append(f); s.M.append('Paint')
        s.F.append((L[0], L[1], g[0][1])) if False else None
        s.g = getattr(s, 'g', {}); s.g[e] = g
        for r, k in d.get('creases', []):
            for c in range(6): s.crease[(g[r][c], g[r][c + 1])] = k
    # ---- the smooth body. seal: width of the black rubber round the glass
    def mesh(s, level=2, seal=.014, sink=.010, name='skin'):
        me = bpy.data.meshes.new(name); bm = bmesh.new(); V = [bm.verts.new(B(*p)) for p in s.P]; cl = bm.edges.layers.float.new('crease_edge'); names = ['Paint', 'glass', 'black', 'dark'] + sorted({m for m in s.M} - {'Paint', 'glass', 'black', 'dark'})
        for f, m in zip(s.F, s.M):
            q = bm.faces.new([V[k] for k in f]); q.material_index = names.index(m); q.smooth = True
        bm.edges.ensure_lookup_table(); E = lambda a, b: bm.edges.get((V[a], V[b]))
        for (a, b), k in s.crease.items(): e = E(a, b); e[cl] = k
        for a, b in s.seam: E(a, b).seam = True
        geo = bm.verts[:] + bm.edges[:] + bm.faces[:]; r = bmesh.ops.duplicate(bm, geom=geo); nv = [g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)]
        for v in nv: v.co.x = -v.co.x
        bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if abs(v.co.x) < 1e-5], dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        c = sum((f.normal.dot(f.calc_center_median() - Vector((0, 0, .7))) for f in bm.faces)); 
        if c < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        for m in names: me.materials.append(MAT[m])
        if level: q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = level; q.use_limit_surface = False
        dg = bpy.context.evaluated_depsgraph_get(); m2 = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = m2; bpy.data.meshes.remove(me); s.tree = None
        s.seams = [[inv(m2.vertices[k].co) for k in e.vertices] + [inv(sum((m2.vertices[k].normal for k in e.vertices), Vector()).normalized())] for e in m2.edges if e.use_seam]
        if seal:
            bm = bmesh.new(); bm.from_mesh(m2); fl = [f for f in bm.faces if f.material_index == 1]; r = bmesh.ops.inset_region(bm, faces=fl, thickness=seal, depth=0, use_even_offset=True, use_boundary=True)
            for f in r['faces']: f.material_index = 2
            if sink: 
                g = {v for f in bm.faces if f.material_index == 1 for v in f.verts}
                for v in g: v.co -= v.normal * sink
            bm.to_mesh(m2); bm.free()
        bm = bmesh.new(); bm.from_mesh(m2); r = bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0)  # a floor, so that the shape is closed
        for f in r['faces']: f.material_index = 3
        bmesh.ops.triangulate(bm, faces=r['faces']); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(m2); bm.free()
        for p in m2.polygons: p.use_smooth = p.material_index != 3
        s.o = o; return o
    def ray(s, p, dr, far=6):
        if s.tree is None: dg = bpy.context.evaluated_depsgraph_get(); s.tree = BVHTree.FromObject(s.o, dg)
        a = B(*p); u = B(*dr).normalized(); h = s.tree.ray_cast(a - u * far, u); return (inv(h[0]), inv(h[1])) if h[0] else None
def smooth_normals(o, src):  # after a cut the skin keeps the soft shading it had before
    m = o.modifiers.new('n', 'DATA_TRANSFER'); m.object = src; m.use_loop_data = True; m.data_types_loops = {'CUSTOM_NORMAL'}; m.loop_mapping = 'POLYINTERP_NEAREST'; m.use_max_distance = True; m.max_distance = .004
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me; return o
# A thin plate that lies on the skin: lamps, grille, number plate, badges. c: four corners [(a, b), ...] seen along the direction dr. bow: how far each side is bent outwards.
def patch(sk, c, dr, m, lift=.004, n=8, k=4, bow=(0, 0, 0, 0), thick=0, axis=None, base=(0, 0, 0), parent=None, inset=0):
    lift = lift if lift < .003 else lift * 1.9; ax = axis or ((1, 0, 0), (0, 1, 0)); L = []; D = Vector(dr).normalized()
    def at(u, v):
        a = [c[0][i] * (1 - u) * (1 - v) + c[1][i] * u * (1 - v) + c[2][i] * u * v + c[3][i] * (1 - u) * v for i in (0, 1)]; e = 4 * u * (1 - u); g = 4 * v * (1 - v); a[1] -= bow[0] * e * (1 - v); a[1] += bow[2] * e * v; a[0] += bow[1] * g * u; a[0] -= bow[3] * g * (1 - u); return a
    P = []; ok = {}
    for i in range(n + 1):
        for j in range(k + 1):
            a = at(inset + (1 - 2 * inset) * i / n, inset + (1 - 2 * inset) * j / k); p = Vector(base) + Vector(ax[0]) * a[0] + Vector(ax[1]) * a[1]; h = sk.ray(tuple(p), dr)
            if h: q = Vector(h[0]) + Vector(h[1]) * lift; ok[(i, j)] = len(P); P.append(tuple(q))
    F = [(ok[(i, j)], ok[(i + 1, j)], ok[(i + 1, j + 1)], ok[(i, j + 1)]) for i in range(n) for j in range(k) if all(t in ok for t in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)))]
    if not F: return None
    me = bpy.data.meshes.new('pl'); me.from_pydata([B(*p) for p in P], [], F); bm = bmesh.new(); bm.from_mesh(me); out = -(B(*dr)).normalized()
    if thick: r = bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=thick)
    if not thick:
        if sum(f.normal.dot(out) for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    else: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free(); return add('pl', me, m, 50, parent=parent)
def both(f):  # the same thing on the left and on the right
    for e in (1, -1): f(e)
def gaps(sk, w=.0045, lift=.0012, keep=lambda p: True):  # dark lines where two panels meet
    P = []; F = []
    for a, b, n in sk.seams:
        A, C, N = Vector(a), Vector(b), Vector(n)
        if not keep(a) or not keep(b): continue
        t = (C - A).normalized(); s = t.cross(N).normalized() * w; i = len(P); u = t * w * .5; P += [A - s - u + N * lift, A + s - u + N * lift, C + s + u + N * lift, C - s + u + N * lift]; F.append((i, i + 1, i + 2, i + 3) if (P[i + 1] - P[i]).cross(P[i + 2] - P[i]).dot(N) > 0 else (i + 3, i + 2, i + 1, i))
    if not F: return
    me = bpy.data.meshes.new('gap'); me.from_pydata([B(*p) for p in P], [], F); add('gap', me, 'gap', 60)
def grab(sk, l, dr, axis, lift): return [tuple(Vector(h[0]) + Vector(h[1]) * lift) for h in (sk.ray(tuple(Vector(axis[0]) * a + Vector(axis[1]) * b), dr) for a, b in l) if h]
