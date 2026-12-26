# Builds the everyday vehicles: hatchback, van, SUV, police cars, and the garage's pickup, cargo truck and auto-rickshaw.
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
def pickup():
    setup(); W = .95
    o = loft([(2.52, rrect(.84, .50, .93, .1)), (2.42, rrect(.92, .42, 1.0, .12)), (1.9, rrect(W, .38, 1.05, .12, .90)), (1.05, rrect(W, .36, 1.12, .12, .90)), (.9, rrect(W, .36, 1.16, .10, .91)), (-.7, rrect(W, .36, 1.16, .10, .91)), (-.82, rrect(W, .38, 1.14, .08, .92)), (-2.45, rrect(W, .42, 1.14, .08, .92)), (-2.6, rrect(.92, .46, 1.12, .08, .90))], 'Paint', smooth=45)
    for s in (-1, 1):
        for z in (1.62, -1.62): cutcyl(o, s * .98, .44, z, .52, .7)
    cut(o, box(-.79, .79, .66, 1.5, -2.5, -.86, 'dark')); cut(o, box(-.80, .80, .6, 1.5, -.62, .84, 'dark'))
    box(-.80, .80, .62, .67, -2.5, -.86, 'trim'); [box(x - .02, x + .02, .67, .69, -2.46, -.9, 'black') for x in (-.6, -.36, -.12, .12, .36, .6)]; box(-.80, .80, .52, .6, -.62, .84, 'dark'); [box(min(s * .5, s * .78), max(s * .5, s * .78), .5, .96, z - .5, z + .5, 'dark') for s in (-1, 1) for z in (1.62,)]; [box(min(s * .58, s * .80), max(s * .58, s * .80), .66, .96, -2.14, -1.1, 'trim', .03) for s in (-1, 1)]
    quad8([(.86, 1.15, 1.02), (.86, 1.15, -.70), (-.86, 1.15, -.70), (-.86, 1.15, 1.02)], [(.70, 1.74, .36), (.70, 1.74, -.58), (-.70, 1.74, -.58), (-.70, 1.74, .36)], 'glass'); r = box(-.74, .74, 1.72, 1.80, -.64, .42, 'Paint', .035, seg=3)
    for s in (-1, 1):
        tube([(s * .865, 1.13, 1.03), (s * .705, 1.75, .37)], .036, 'Paint'); tube([(s * .87, 1.14, .02), (s * .71, 1.76, -.02)], .034, 'Paint'); tube([(s * .865, 1.13, -.71), (s * .705, 1.75, -.59)], .05, 'Paint'); tube([(s * .71, 1.755, .38), (s * .71, 1.755, -.6)], .03, 'Paint')
        for z in (1.62, -1.62): arch(s * .955, .44, z, .53, .05)
        for z in (.92, .03, -.66): box(min(s * .945, s * .957), max(s * .945, s * .957), .5, 1.12, z - .008, z + .008, 'black')
        for z in (.14, -.52): box(min(s * .95, s * .975), max(s * .95, s * .975), .98, 1.015, z, z + .15, 'black', .008)
        tube([(s * .98, .36, 1.05), (s * 1.0, .34, .9), (s * 1.0, .34, -.9), (s * .98, .36, -1.05)], .04, 'black'); box(min(s * .93, s * 1.16), max(s * .93, s * 1.16), 1.16, 1.34, .84, .92, 'black', .03); tube([(s * .86, 1.2, .9), (s * 1.0, 1.24, .88)], .018, 'black')
        box(min(s * .62, s * .86), max(s * .62, s * .86), .76, .92, 2.44, 2.55, 'head', .02); box(min(s * .87, s * .925), max(s * .87, s * .925), .76, .92, 2.30, 2.5, 'amber', .01); box(min(s * .80, s * .925), max(s * .80, s * .925), .74, 1.06, -2.63, -2.55, 'tail', .015); cyl(s * .58, .50, 2.72, .07, .06, 'z', 'head')
    box(-.60, .60, .70, .95, 2.44, 2.545, 'black', .02); [box(-.58, .58, y, y + .022, 2.545, 2.56, 'steel') for y in (.745, .80, .855, .91)]; box(-.97, .97, .38, .60, 2.42, 2.74, 'trim', .06, seg=3); box(-.94, .94, .40, .56, -2.80, -2.56, 'trim', .04); box(-.30, .30, .62, .73, -2.64, -2.60, 'steel')
    tube([(-.46, .56, 2.76), (-.46, .98, 2.72), (-.40, 1.05, 2.70), (.40, 1.05, 2.70), (.46, .98, 2.72), (.46, .56, 2.76)], .035, 'black'); [box(min(s * .22, s * .44), max(s * .22, s * .44), 1.08, 1.115, 1.2, 1.6, 'black', .01) for s in (-1, 1)]
    for z in (-.98, -1.18): tube([(-.80, 1.12, z), (-.80, 1.60, z), (-.70, 1.76, z), (.70, 1.76, z), (.80, 1.60, z), (.80, 1.12, z)], .038, 'black')
    for x in (-.52, -.18, .18, .52): cyl(x, 1.90, -1.02, .10, .10, 'z', 'black', seg=18); cyl(x, 1.90, -.965, .085, .02, 'z', 'head', seg=18)
    tube([(-.74, 1.13, -2.5), (-.74, 1.13, -1.25)], .02, 'black'); tube([(.74, 1.13, -2.5), (.74, 1.13, -1.25)], .02, 'black'); box(-.35, .25, .69, 1.0, -2.2, -1.5, 'wood', .02); box(.3, .62, .69, .95, -1.75, -1.3, 'black', .03)
    seats([(.42, .80, .12), (-.42, .80, .12)], back=.55); seats([(0, .80, -.42)], .7, .38); dash(-.42, 1.08, .55, .80)
    for k, (n, x, z) in enumerate((('wheel_fl', .82, 1.62), ('wheel_fr', -.82, 1.62), ('wheel_rl', .82, -1.62), ('wheel_rr', -.82, -1.62))): wheel(n, k, x, .42, z, .42, .14, 6, .58)
    save_car('pickup')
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
# One recipe for ordinary cars. Heights: hood, belt (lower edge of the windows), roof, tail. Places along z: nose, cowl, roof front, roof back, rear glass, end.
def car(name, W, nose, end, hood, belt, roof, tail, cowl, rf, rb, rg, zf, zr, xw, r, paint, seatsAt, back=.55, trim=0, rails=0, police=0, van=0, spokes=5, rear=None):
    setup(); MAT['Paint'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*paint, 1); mat('white', '#ececea', .4, .1); mat('Stripe', '#123a8c', .45, .2); mat('LightRed', '#7a0f0a', .3, 0, '#ff2010', 5); mat('LightBlue', '#0a1a7a', .3, 0, '#2050ff', 5); lo = .20 + r * .18; T = W - .05
    S = [(nose, rrect(W * .84, lo + .16, hood - .20, .10, W * .80)), (nose - .10, rrect(W * .95, lo + .02, hood - .07, .14, W * .90)), (nose - .45, rrect(W, lo - .02, hood - .01, .14, T - .05)), ((nose + cowl) / 2, rrect(W, lo - .02, hood + (belt - hood) * .45, .12, T - .03)), (cowl, rrect(W, lo - .02, belt, .09, T)), ((cowl + rg) / 2, rrect(W, lo - .02, belt + .01, .09, T)), (rg, rrect(W, lo - .02, belt + .01, .09, T)), ((rg + end) / 2, rrect(W, lo, tail, .11, T - .02)), (end + .10, rrect(W * .96, lo + .03, tail - .02, .13, W * .90)), (end, rrect(W * .88, lo + .16, tail - .14, .10, W * .84))]
    L = []  # a short nose or tail has no room for every outline
    for q in S:
        if not L or q[0] < L[-1][0] - .04: L.append(q)
    if L[-1][0] > end + .001: L[-1] = S[-1]
    o = loft(L, 'Paint', smooth=45)
    for s in (-1, 1):
        for z in (zf, zr): cutcyl(o, s * W, r + .02, z, r * 1.20, .66)
    cut(o, box(-W + .12, W - .12, .34, belt + .5, max(rg, zr + r * 1.2 + .02) + .02, cowl - .12, 'dark')); box(-W + .13, W - .13, .32, .38, rg, cowl - .1, 'dark'); [box(min(s * .46, s * (W - .1)), max(s * .46, s * (W - .1)), .3, min(.3 + r * 1.75, (hood if z > 0 else tail) - .19), z - r * 1.22, z + r * 1.22, 'dark') for s in (-1, 1) for z in (zf, zr)]
    g = T - .02; t = W * (.80 if not van else .88); quad8([(g, belt - .02, cowl + .03), (g, belt - .02, rg), (-g, belt - .02, rg), (-g, belt - .02, cowl + .03)], [(t, roof - .05, rf), (t, roof - .05, rb), (-t, roof - .05, rb), (-t, roof - .05, rf)], 'glass')
    loft([(rf + .03, rrect(t - .06, roof - .085, roof - .025, .025, t - .10)), (rf - .10, rrect(t + .03, roof - .10, roof - .005, .04, t - .05)), ((rf + rb) / 2, rrect(t + .035, roof - .10, roof + .025, .05, t - .04)), (rb + .08, rrect(t + .03, roof - .10, roof, .04, t - .05)), (rb - .05, rrect(t - .03, roof - .09, roof - .04, .02, t - .08))], 'Paint', smooth=55)
    bp = (cowl + rg) / 2 + .02 if not rear else rear; tp = (rf + rb) / 2 if not rear else rear
    for s in (-1, 1):
        P = lambda z0, y0, z1, y1, q, m='Paint': tube([(s * (g + .004), y0, z0), (s * (t + .012), y1, z1)], q, m)
        P(cowl + .03, belt - .03, rf, roof - .05, .035); P(rg, belt - .03, rb, roof - .05, .06 if not van else .05); P(bp, belt - .02, bp + (tp - bp) * .6, roof - .06, .036, 'black'); tube([(s * (t + .012), roof - .055, rf), (s * (t + .012), roof - .055, rb)], .028, 'Paint'); tube([(s * (T + .012), belt - .005, cowl - .05), (s * (T + .012), belt - .005, rg + .03)], .010, 'black')
        for z in (cowl - .08, bp, max(rg + .10, zr + r * 1.25)): box(min(s * (W - .012), s * (W + .003)), max(s * (W - .012), s * (W + .003)), lo + .10, belt - .06, z - .006, z + .006, 'black')
        for z in (bp + .07, max(rg + .2, zr + r * 1.25) + .06): box(min(s * (W - .01), s * (W + .018)), max(s * (W - .01), s * (W + .018)), belt - .17, belt - .135, z, z + .14, 'black', .008)
        for z in (zf, zr): arch(s * (W - .012), r + .02, z, r * 1.21, .034 if trim else .018, 'trim' if trim else 'Paint', 4, 176)
        box(min(s * (W - .02), s * (W + .014)), max(s * (W - .02), s * (W + .014)), lo - .04, lo + (.10 if trim else .03), zr + r * 1.3, zf - r * 1.3, 'trim', .015); box(min(s * (W - .02), s * (W + .17)), max(s * (W - .02), s * (W + .17)), belt + .02, belt + .15, cowl - .16, cowl - .07, 'black', .025)
        box(min(s * W * .50, s * W * .86), max(s * W * .50, s * W * .86), hood - .25, hood - .125, nose - .07, nose + .012, 'head', .02); box(min(s * W * .85, s * W * .955), max(s * W * .85, s * W * .955), hood - .25, hood - .14, nose - .24, nose - .06, 'amber', .012); yt = tail - (.34 if not van else .55); box(min(s * W * .66, s * W * .945), max(s * W * .66, s * W * .945), yt, yt + (.17 if not van else .36), end - .008, end + .12, 'tail', .02); box(min(s * .5, s * .62), max(s * .5, s * .62), lo + .13, lo + .19, nose + .01, nose + .035, 'head', .01)
    box(-W * .46, W * .46, hood - .25, hood - .13, nose - .05, nose + .018, 'black', .02); [box(-W * .44, W * .44, hood - .235 + i * .032, hood - .225 + i * .032, nose + .016, nose + .026, 'steel') for i in range(4)]; box(-W * .93, W * .93, lo + .03, lo + .17, nose - .12, nose + .06, 'trim' if trim else 'Paint', .04, seg=3); box(-W * .55, W * .55, lo + .06, lo + .14, nose + .045, nose + .068, 'black', .01); box(-W * .93, W * .93, lo + .05, lo + .20, end - .06, end + .12, 'trim' if trim else 'Paint', .04, seg=3); box(-.26, .26, lo + .19, lo + .30, nose + .016, nose + .03, 'white', .004); box(-.26, .26, lo + .24, lo + .35, end - .026, end - .004, 'white', .004)
    tube([(.05, belt + .02, cowl + .02), (W * .55, belt + .05, cowl - .03)], .009, 'black'); tube([(-W * .5, belt + .02, cowl + .02), (-.02, belt + .05, cowl - .03)], .009, 'black'); tube([(-W * .5, lo + .04, end + .2), (-W * .5, lo + .04, end - .08)], .032, 'steel')
    if rails: [tube([(s * (t - .05), roof - .02, rf - .2), (s * (t - .05), roof + .06, rf - .3), (s * (t - .05), roof + .06, rb + .2), (s * (t - .05), roof - .02, rb + .1)], .018, 'black') for s in (-1, 1)]
    if van:  # the load space has metal sides
        for s in (-1, 1): quad8([(s * (g + .012), belt - .02, rear - .02), (s * (g + .012), belt - .02, rg + .02), (s * (g - .012), belt - .02, rg + .02), (s * (g - .012), belt - .02, rear - .02)], [(s * (t + .014), roof - .06, rear - .02), (s * (t + .014), roof - .06, rb), (s * (t - .012), roof - .06, rb), (s * (t - .012), roof - .06, rear - .02)], 'Paint')
    f = seatsAt[0]; seats([f, (-f[0], f[1], f[2])], back=back); dash(f[0], f[1] + .32, cowl - .42, W - .16)
    if len(seatsAt) > 2: q = seatsAt[2]; seats([(0, q[1], q[2])], W - .28, back - .12)
    if police:
        for s in (-1, 1):
            box(min(s * (W - .004), s * (W + .006)), max(s * (W - .004), s * (W + .006)), belt - .36, belt - .21, zr + r * 1.25, zf - r * 1.25, 'Stripe'); text('POLICE', s * (W + .008), belt - .285, (cowl + rg) / 2 - .04, .17, 'white', 'left' if s > 0 else 'right', .002)
        text('POLICE', 0, hood + (belt - hood) * .42 + .012, (nose + cowl) / 2 + .16, .22, 'Stripe', 'up', .004); box(-.56, .56, roof + .02, roof + .06, -.10, .12, 'black', .015); box(.06, .54, roof + .055, roof + .14, -.08, .10, 'LightBlue', .025); box(-.54, -.06, roof + .055, roof + .14, -.08, .10, 'LightRed', .025); box(-.05, .05, roof + .055, roof + .13, -.07, .09, 'white', .01)
    for k, (n, x, z) in enumerate((('wheel_fl', xw, zf), ('wheel_fr', -xw, zf), ('wheel_rl', xw, zr), ('wheel_rr', -xw, zr))): wheel(n, k, x, r, z, r, .115 if r < .36 else .13, spokes, .62)
    save_car(name)
WHITE = (.80, .80, .78); SU = dict(W=.95, nose=2.33, end=-2.33, hood=1.03, belt=1.12, roof=1.78, tail=1.12, cowl=1.10, rf=.52, rb=-1.98, rg=-2.18, zf=1.42, zr=-1.40, xw=.84, r=.40, seatsAt=[(-.42, .72, .25), (.42, .72, .25), (-.42, .72, -.75)], trim=1, rails=1, spokes=6)
ALL = {'hatchback': lambda: car('hatchback', .85, 1.90, -1.90, .87, .95, 1.48, .97, .98, .32, -1.32, -1.66, 1.24, -1.22, .755, .32, WHITE, [(-.36, .50, .1), (.36, .50, .1), (-.36, .50, -.80)]),
       'van': lambda: car('van', .93, 2.31, -2.31, .98, 1.12, 2.04, 1.14, 1.62, 1.02, -2.08, -2.18, 1.50, -1.45, .82, .35, WHITE, [(-.42, .75, .75), (.42, .75, .75)], back=.62, van=1, rear=.42, trim=1),
       'escort': lambda: car('escort_suv', paint=(.006, .007, .008), **SU), 'policesuv': lambda: car('police_suv', paint=(.84, .85, .84), police=1, **SU),
       'policecar': lambda: car('police_sedan', .90, 2.26, -2.26, .88, .94, 1.42, .95, .96, .28, -.80, -1.36, 1.42, -1.38, .80, .33, (.84, .85, .84), [(-.40, .50, .1), (.40, .50, .1), (-.40, .50, -.85)], police=1),
       'pickup': pickup, 'cargo': cargo, 'rickshaw': rickshaw}
if __name__ == '__main__':
    for k in sys.argv[1:] or ALL: ALL[k]()
