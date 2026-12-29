# Builds the garage's cargo truck and auto-rickshaw. The cars, buses and the scooter come from build_cars.py.
# Run with Blender's Python: pip install bpy, then python tools/vehicles/build_garage.py [names...]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
def setup():
    clear()
    for a in (('Paint', '#c2571a', .35, .4), ('black', '#141618', .55, .2), ('trim', '#1b1d1f', .75, .1), ('steel', '#a3a8ac', .3, .9), ('dark', '#0b0c0d', .8, .1), ('rubber', '#0d0e0e', .92), ('seat', '#2a2c2f', .9), ('canvas', '#d9a514', .85), ('cargo', '#d8d6cc', .55, .3), ('wood', '#7b5a38', .8), ('red', '#8e1d14', .6)): mat(*a)
    mat('glass', '#0d1519', .06, .1, alpha=.55); mat('head', '#ffffff', .2, 0, '#fff1d6', 6); mat('tail', '#7a0f0a', .3, 0, '#ff2010', 4); mat('amber', '#d9760c', .3, 0, '#ff8a10', 2)
def arch(x, y, z, r, t, m='trim', a0=8, a1=172):  # a flare around a wheel
    tube([(x, y + math.sin(math.radians(a)) * r, z + math.cos(math.radians(a)) * r) for a in range(a0, a1 + 1, 12)], t, m, seg=8)
def quad8(b, t, m, bevel=0):  # a cabin: four corners below, four above
    me = bpy.data.meshes.new('q'); v = [B(*p) for p in b + t]; me.from_pydata(v, [], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return add('q', me, m, 30, bevel)
def cutcyl(o, x, y, z, r, h): cut(o, cyl(x, y, z, r, h, 'x', 'dark', 'cc', 40))
def seats(l, w=.25, back=.62, m='seat'):
    for x, y, z in l: box(x - w, x + w, y - .13, y, z - .24, z + .26, m, .04); b = box(x - w, x + w, y - .05, y + back, z - .36, z - .24, m, .05); box(x - .13, x + .13, y + back + .02, y + back + .2, z - .36, z - .27, m, .03)
def dash(x, y, z, w):  # dashboard and steering wheel for a driver on side x
    box(-w, w, y - .28, y + .02, z, z + .3, 'black', .05); n = 18; tube([(x + math.cos(i / n * 6.2832) * .17, y + .1 + math.sin(i / n * 6.2832) * .16, z - .12 - math.sin(i / n * 6.2832) * .06) for i in range(n + 1)], .014, 'black'); cyl(x, y + .05, z - .05, .02, .2, 'z', 'black')
def cargo():
    setup(); W = 1.05; MAT['Paint'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.02, .10, .30, 1)
    o = loft([(3.36, rrect(.96, .62, 1.42, .12, .92)), (3.28, rrect(1.03, .52, 1.52, .14, .99)), (2.9, rrect(W, .48, 1.60, .12, 1.0)), (1.55, rrect(W, .48, 1.62, .10, 1.01))], 'Paint', smooth=45); cut(o, box(-.93, .93, .9, 1.9, 1.75, 2.98, 'dark'))
    for s in (-1, 1): cutcyl(o, s * 1.02, .47, 2.36, .56, .7)
    quad8([(.99, 1.60, 3.26), (.99, 1.60, 1.56), (-.99, 1.60, 1.56), (-.99, 1.60, 3.26)], [(.88, 2.42, 2.98), (.88, 2.42, 1.62), (-.88, 2.42, 1.62), (-.88, 2.42, 2.98)], 'glass'); r = loft([(3.02, rrect(.86, 2.38, 2.50, .05)), (2.9, rrect(.92, 2.36, 2.56, .07)), (1.6, rrect(.93, 2.36, 2.60, .07))], 'Paint', smooth=45); box(-.96, .96, 1.55, 2.4, 1.54, 1.62, 'Paint', .02)
    for s in (-1, 1):
        tube([(s * .985, 1.60, 3.25), (s * .885, 2.42, 2.98)], .045, 'Paint'); tube([(s * .985, 1.60, 1.78), (s * .885, 2.42, 1.78)], .07, 'Paint'); arch(s * 1.04, .47, 2.36, .57, .05)
        box(min(s * .72, s * .96), max(s * .72, s * .96), .80, 1.02, 3.30, 3.40, 'head', .03); box(min(s * .96, s * 1.03), max(s * .96, s * 1.03), .82, 1.0, 3.18, 3.34, 'amber', .02); tube([(s * 1.0, 2.2, 3.0), (s * 1.24, 2.12, 3.14), (s * 1.24, 1.72, 3.12), (s * 1.0, 1.66, 3.05)], .016, 'black'); box(min(s * 1.17, s * 1.32), max(s * 1.17, s * 1.32), 1.74, 2.10, 3.09, 3.13, 'black', .02)
        for z in (3.06, 2.02): box(min(s * 1.045, s * 1.056), max(s * 1.045, s * 1.056), .62, 1.56, z - .008, z + .008, 'black')
        box(min(s * 1.05, s * 1.08), max(s * 1.05, s * 1.08), 1.30, 1.34, 2.08, 2.24, 'black', .008); box(min(s * .82, s * 1.06), max(s * .82, s * 1.06), .40, .46, 2.9, 3.2, 'steel', .01); box(min(s * .86, s * 1.02), max(s * .86, s * 1.02), .62, .80, -3.52, -3.46, 'tail', .015)
        box(min(s * .98, s * 1.03), max(s * .98, s * 1.03), .42, .60, -1.3, 1.15, 'steel', .01); [box(min(s * .98, s * 1.02), max(s * .98, s * 1.02), .42, .95, z, z + .05, 'black') for z in (-1.3, -.1, 1.1)]
    box(-.62, .62, .74, 1.34, 3.31, 3.385, 'black', .03); [box(-.58, .58, y, y + .035, 3.38, 3.40, 'steel') for y in (.80, .90, 1.0, 1.1, 1.2)]; box(-1.06, 1.06, .40, .66, 3.22, 3.50, 'trim', .06, seg=3); box(-.3, .3, .46, .58, 3.5, 3.515, 'steel'); [tube([(x, 1.63, 3.27), (x - .32, 1.9, 3.19)], .012, 'black') for x in (.5, -.1)]
    for x in (-.42, .42): box(x - .06, x + .06, .62, .82, -3.4, 1.6, 'black', .01)
    c = box(-1.08, 1.08, .92, 3.02, -3.45, 1.42, 'cargo', .03); [box(min(s * 1.075, s * 1.10), max(s * 1.075, s * 1.10), .96, 2.98, z, z + .05, 'cargo', .01) for s in (-1, 1) for z in [-3.3 + i * .39 for i in range(12)]]; [box(-1.10, 1.10, y, y + .08, -3.47, 1.44, 'steel', .015) for y in (.90, 2.96)]
    for x in (-.53, .53): box(x - .50, x + .50, 1.02, 2.94, -3.50, -3.45, 'cargo', .02); [tube([(x + e * .3, 1.0, -3.53), (x + e * .3, 2.96, -3.53)], .018, 'steel') for e in (-1, 1)]; box(x - .1, x + .1, 1.7, 1.76, -3.56, -3.52, 'black', .01)
    box(-1.0, 1.0, .46, .56, -3.62, -3.48, 'trim', .03); [box(min(s * 1.078, s * 1.104), max(s * 1.078, s * 1.104), 1.5, 1.78, -3.44, 1.40, 'red') for s in (-1, 1)]; cyl(.72, .62, .55, .24, .9, 'z', 'steel', 'tank', 20)
    seats([(.52, 1.18, 2.12), (-.52, 1.18, 2.12)], back=.66); dash(-.52, 1.50, 2.62, .92); box(-.93, .93, .86, .92, 1.75, 2.98, 'dark')
    for k, (n, x, z, w) in enumerate((('wheel_fl', .90, 2.36, .13), ('wheel_fr', -.90, 2.36, .13), ('wheel_rl', .86, -1.95, .22), ('wheel_rr', -.86, -1.95, .22))): wheel(n, k, x, .47, z, .47, w, 8, .56)
    for s in (-1, 1): arch(s * .95, .47, -1.95, .55, .035, 'black', 20, 160)
    save_car('cargo_truck')
def rickshaw():
    setup(); MAT['Paint'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.02, .16, .06, 1); W = .64
    o = loft([(1.34, rrect(.10, .34, .74, .06)), (1.24, rrect(.24, .28, .98, .10, .22)), (1.05, rrect(.40, .26, 1.06, .12, .34)), (.78, rrect(.55, .26, 1.02, .12, .48)), (.62, rrect(.60, .26, .60, .08)), (-.05, rrect(W, .26, .50, .08)), (-.2, rrect(W, .26, .92, .08)), (-1.0, rrect(W, .28, .96, .08)), (-1.34, rrect(.58, .36, .92, .10))], 'Paint', smooth=50)
    cutcyl(o, 0, .22, 1.0, .33, .30); cut(o, box(-.54, .54, .40, 1.4, -.98, .60, 'dark'))
    for s in (-1, 1): cutcyl(o, s * .62, .24, -.72, .33, .34); arch(s * .645, .24, -.72, .34, .03, 'Paint', 5, 175); tube([(s * .47, 1.02, .82), (s * .47, 1.55, .58), (s * .56, 1.62, .4), (s * .58, 1.62, -1.0), (s * .57, .9, -1.22)], .02, 'black'); tube([(s * .60, .5, -.06), (s * .58, 1.62, -.06)], .018, 'black'); tube([(s * .60, .94, -.2), (s * .59, .94, -.95)], .016, 'steel'); box(min(s * .44, s * .56), max(s * .44, s * .56), .66, .78, -1.40, -1.33, 'tail', .015); box(min(s * .30, s * .42), max(s * .30, s * .42), .60, .68, 1.13, 1.2, 'amber', .012); tube([(s * .44, 1.18, .80), (s * .62, 1.24, .88)], .01, 'black'); box(min(s * .58, s * .70), max(s * .58, s * .70), 1.18, 1.32, .87, .89, 'black', .015)
    quad8([(.47, 1.0, .86), (.46, 1.0, .82), (-.46, 1.0, .82), (-.47, 1.0, .86)], [(.45, 1.54, .62), (.44, 1.54, .58), (-.44, 1.54, .58), (-.45, 1.54, .62)], 'glass')
    loft([(.72, rrect(.47, 1.54, 1.60, .03)), (.5, rrect(.56, 1.56, 1.70, .06, .50)), (-.2, rrect(.61, 1.56, 1.76, .08, .52)), (-.95, rrect(.61, 1.54, 1.74, .08, .52)), (-1.22, rrect(.60, 1.40, 1.62, .08, .54))], 'canvas', smooth=60); quad8([(.58, .92, -1.34), (.58, .92, -1.28), (-.58, .92, -1.28), (-.58, .92, -1.34)], [(.58, 1.58, -1.22), (.58, 1.58, -1.16), (-.58, 1.58, -1.16), (-.58, 1.58, -1.22)], 'canvas'); box(-.26, .26, 1.14, 1.38, -1.34, -1.27, 'glass')
    cyl(0, .86, 1.27, .10, .08, 'z', 'steel', seg=22); cyl(0, .86, 1.315, .085, .02, 'z', 'head', seg=22); tube([(-.30, 1.06, .70), (-.12, 1.02, .78), (.12, 1.02, .78), (.30, 1.06, .70)], .018, 'black'); cyl(0, .9, .82, .03, .3, 'y', 'black'); box(-.18, .18, .42, .52, -1.42, -1.38, 'steel'); box(-.5, .5, .36, .42, -.98, .60, 'trim'); arch(0, .22, 1.0, .30, .05, 'Paint', 10, 150)
    box(-.24, .24, .42, .62, .12, .46, 'seat', .05); box(-.22, .22, .62, .98, .06, .12, 'seat', .04); box(-.52, .52, .42, .66, -.86, -.40, 'seat', .06); box(-.52, .52, .66, 1.12, -.98, -.86, 'seat', .06); box(-.54, .54, .4, .96, -.06, -.02, 'Paint', .01)
    wheel('wheel_f', 0, 0, .22, 1.0, .22, .055, 5, .6); wheel('wheel_rl', 1, .54, .24, -.72, .24, .06, 5, .6); wheel('wheel_rr', 2, -.54, .24, -.72, .24, .06, 5, .6); save_car('rickshaw')
ALL = {'cargo': cargo, 'rickshaw': rickshaw}
if __name__ == '__main__':
    for k in sys.argv[1:] or ALL: ALL[k]()
