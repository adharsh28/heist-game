#!/usr/bin/env python3
"""Builds the realistic, rigged cast as GLB files from the CC0 MakeHuman data set.

Every face here is original: it is made by mixing MakeHuman shape targets, not by copying a photo or a person.
Usage: build_characters.py <makehuman data dir> <mpfb game_engine weights json> <mesh2motion skeleton json> <out dir> [names...]
"""
import sys, os, json, struct, re, io
import numpy as np, cv2

DATA, WEIGHTS, SKEL, OUT = sys.argv[1:5]; ONLY = sys.argv[5:]
T = np.load(f'{DATA}/targets.npz'); rng = np.random.default_rng(4)
base = np.load(f'{DATA}/3dobjs/base.npz', allow_pickle=True)
names = base['fgstr'].tobytes().decode(); gi = list(base['fgidx']) + [len(names)]
GROUPS = [names[a:b] for a, b in zip(gi, gi[1:])]
BODY = [i for i, g in enumerate(GROUPS) if g.strip('\0 ') == 'body']
W = json.load(open(WEIGHTS))['weights']; MH = json.load(open(f'{DATA}/rigs/game_engine.mhskel')); SRC = json.load(open(SKEL))
NV = len(base['coord'])

def target(v, key, w):
    k = f'targets/{key}'
    if abs(w) < 1e-4: return
    if k + '.index' not in T: raise KeyError(key)
    v[T[k + '.index']] += T[k + '.vector'] * 1e-3 * w

def tri(x, lo, mid, hi):  # weights of a three-step slider
    return {lo: max(0, 1 - 2 * x), mid: 1 - abs(2 * x - 1), hi: max(0, 2 * x - 1)}

def body(c):
    v = base['coord'].astype(np.float64).copy(); g = c.get('sex', 'male'); age = c.get('age', 0)  # age 0 young .. 1 old
    ages = {'young': 1 - age, 'old': age}; mus = tri(c.get('muscle', .6), 'minmuscle', 'averagemuscle', 'maxmuscle'); wgt = tri(c.get('weight', .5), 'minweight', 'averageweight', 'maxweight')
    for a, aw in ages.items():
        for e, ew in c.get('face', {'caucasian': 1}).items(): target(v, f'macrodetails/{e}-{g}-{a}', ew * aw)
        for m, mw in mus.items():
            for w, ww in wgt.items():
                k = aw * mw * ww
                if k < 1e-4: continue
                target(v, f'macrodetails/universal-{g}-{a}-{m}-{w}', k)
                h = c.get('height', 0); target(v, f'macrodetails/height/{g}-{a}-{m}-{w}-{"max" if h > 0 else "min"}height', k * abs(h) * .55)
                target(v, f'macrodetails/proportions/{g}-{a}-{m}-{w}-idealproportions', k * .2)
                if g == 'female': target(v, f'breast/{g}-{a}-{m}-{w}-averagecup-averagefirmness', k) if f'targets/breast/{g}-{a}-{m}-{w}-averagecup-averagefirmness.index' in T else None
    keys = {k.split('/')[-1][:-6]: k[8:-6] for k in T.keys() if k.endswith('.index')}
    for n, w in c.get('shape', {}).items():
        for q in ([f'l-{n}', f'r-{n}'] if f'l-{n}' in keys else [n]): target(v, keys[q], w)
    return v

FACE = {'blink': [('eye-left-closure', 1), ('eye-right-closure', 1)], 'talk': [('mouth-open', .62), ('mouth-part-later', .25)]}
def faces(v):  # the same body with each expression applied
    out = {}
    for n, l in FACE.items():
        q = v.copy()
        for k, w in l: target(q, f'expression/units/caucasian/{k}', w)
        out[n] = q
    return out

def load_part(folder, name):
    d = f'{DATA}/{folder}'; lines = open(f'{d}/{name}.mhclo', errors='ignore').read().splitlines(); sc = {}; refs = []; dele = set(); mode = None; obj = f'{name}.obj'
    for l in lines:
        p = l.split()
        if not p or p[0][0] == '#': continue
        if p[0] in ('x_scale', 'y_scale', 'z_scale'): sc[p[0][0]] = (int(p[1]), int(p[2]), float(p[3])); continue
        if p[0] == 'obj_file': obj = p[1]; continue
        if p[0] == 'verts': mode = 'v'; continue
        if p[0] == 'delete_verts': mode = 'd'; continue
        if mode == 'v' and re.match(r'^-?\d', p[0]):
            refs.append([int(x) for x in p[:3]] + [float(x) for x in p[3:9]] if len(p) >= 9 else [int(p[0])] * 3 + [1, 0, 0, 0, 0, 0])
        elif mode == 'd':
            q = l.replace(' - ', '-').split()
            for x in q:
                if '-' in x: a, b = x.split('-'); dele.update(range(int(a), int(b) + 1))
                elif x.isdigit(): dele.add(int(x))
    return dict(m=np.load(f'{d}/{obj[:-4]}.npz', allow_pickle=True), r=np.array(refs, float), s=sc, d=dele)

def fit(part, v):
    r = part['r']; i = r[:, :3].astype(int); w = r[:, 3:6]; o = r[:, 6:9].copy()
    for ax, k in enumerate('xyz'):
        if k in part['s']: a, b, den = part['s'][k]; o[:, ax] *= abs(v[a, ax] - v[b, ax]) / den
    return (v[i] * w[:, :, None]).sum(1) + o

def mesh(m, pos, faces=None, wrow=None):
    """Splits vertices on UV seams and returns triangles with smooth normals."""
    fv = m['fvert']; fu = m['fuvs']; n4 = m['fvert'].shape[0]; keep = np.ones(n4, bool) if faces is None else faces; fv = fv[keep]; fu = fu[keep]
    nrm = np.zeros_like(pos); a, b, c, d = (pos[fv[:, k]] for k in range(4)); fn = np.cross(c - a, d - b)
    for k in range(4): np.add.at(nrm, fv[:, k], fn)
    nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-12
    pairs = np.stack([fv.reshape(-1), fu.reshape(-1)], 1); uq, inv = np.unique(pairs, axis=0, return_inverse=True); q = inv.reshape(-1, 4)
    t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); ok = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2]); t = t[ok]
    uv = m['texco'][uq[:, 1]].copy(); uv[:, 1] = 1 - uv[:, 1]
    return dict(p=pos[uq[:, 0]], n=nrm[uq[:, 0]], uv=uv, i=t, src=uq[:, 0])

# ---- skeleton: MakeHuman joints, Mesh2Motion bone axes, so its CC0 motion clips play without retargeting
def quat_m(q): x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def m_quat(m):
    t = np.trace(m)
    if t > 0: s = np.sqrt(t + 1) * 2; q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(m))); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(max(1e-12, m[i, i] - m[j, j] - m[k, k] + 1)) * 2; q = [0, 0, 0, 0]; q[i] = s / 4; q[j] = (m[j, i] + m[i, j]) / s; q[k] = (m[k, i] + m[i, k]) / s; q[3] = (m[k, j] - m[j, k]) / s
    q = np.array(q); return q / np.linalg.norm(q)
def align(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); c = np.dot(a, b); x = np.cross(a, b); s = np.linalg.norm(x)
    if s < 1e-7: return np.eye(3)
    k = np.array([[0, -x[2], x[1]], [x[2], 0, -x[0]], [-x[1], x[0], 0]]); return np.eye(3) + k + k @ k * ((1 - c) / s ** 2)
BN = [b for b in SRC if 'leaf' not in b['n']]; IDX = {b['n']: i for i, b in enumerate(BN)}; ALL = {i: b for i, b in enumerate(SRC)}
sw = {}
for i, b in ALL.items():
    R = quat_m(b['r']); t = np.array(b['t'], float)
    if b['p'] >= 0: PR, Pt = sw[ALL[b['p']]['n']]; t = PR @ t + Pt; R = PR @ R
    sw[b['n']] = (R, t)
NEXT = {}  # spine, neck, shoulders and feet keep their own rest shape; limbs follow the clip exactly
for s in 'lr':
    NEXT |= {f'upperarm_{s}': f'lowerarm_{s}', f'lowerarm_{s}': f'hand_{s}', f'hand_{s}': f'middle_01_{s}', f'thigh_{s}': f'calf_{s}', f'calf_{s}': f'foot_{s}'}
    for f in ('index', 'middle', 'ring', 'pinky', 'thumb'): NEXT |= {f'{f}_01_{s}': f'{f}_02_{s}', f'{f}_02_{s}': f'{f}_03_{s}'}

def skeleton(v, off):
    J = {}
    for b in BN:
        n = b['n'];
        if n == 'root': J[n] = np.zeros(3); continue
        J[n] = v[MH['joints'][f'{n}____head']].mean(0) * .1 + off
    out = []; Rw = {}
    for b in BN:
        n = b['n']; R = sw[n][0]
        if n in NEXT: A = align(sw[NEXT[n]][1] - sw[n][1], J[NEXT[n]] - J[n]); R = A @ R; Rw[n + '_A'] = A
        elif re.match(r'(index|middle|ring|pinky|thumb)_03', n): R = Rw[n.replace('_03', '_02') + '_A'] @ R
        Rw[n] = R; p = ALL[b['p']]['n'] if b['p'] >= 0 else None
        lt = J[n] if p is None else Rw[p].T @ (J[n] - J[p]); lr = R if p is None else Rw[p].T @ R
        inv = np.eye(4); inv[:3, :3] = R.T; inv[:3, 3] = -R.T @ J[n]
        out.append(dict(n=n, p=p, t=lt, r=m_quat(lr), inv=inv, w=J[n]))
    return out

BW = np.zeros((NV, len(BN)))
for b, l in W.items():
    if b.lower() == 'root' or not l: continue
    a = np.array(l); BW[a[:, 0].astype(int), IDX[b]] = a[:, 1]
BW[BW.sum(1) == 0, IDX['pelvis']] = 1; BW /= BW.sum(1, keepdims=True)

# ---- textures
def img(p, size=None):
    i = cv2.imread(p, cv2.IMREAD_UNCHANGED)
    if i is None: raise FileNotFoundError(p)
    if i.dtype != np.uint8: i = (i / 257).astype(np.uint8)
    if i.ndim == 2: i = cv2.cvtColor(i, cv2.COLOR_GRAY2BGR)
    return cv2.resize(i, (size, size), interpolation=cv2.INTER_AREA) if size else i
def find(name):
    for r, _, f in os.walk(f'{DATA}/skins'):
        if name in f: return f'{r}/{name}'
def hexc(h): return np.array([int(h[i:i + 2], 16) for i in (5, 3, 1)], np.float32)
def skin(c, S=1024):
    g = c.get('sex', 'male'); L = img(find(c.get('skin_tex', f'young_lightskinned_{g}_diffuse2.png')), S)[:, :, :3].astype(np.float32); D = img(find(f'{"middleage" if c.get("age", 0) > .4 else "young"}_darkskinned_{g}_diffuse.png'), S)[:, :, :3].astype(np.float32)
    t = c.get('tone', .4); x = np.exp(np.log(L + 2) * (1 - t) + np.log(D + 2) * t) - 2; x *= np.array(c.get('grade', [.97, 1.0, 1.04]), np.float32); f = S / 800; r = np.random.default_rng(3)
    if c.get('beard', 0):
        m = np.zeros((S, S), np.float32); P = lambda l: (np.array(l) * f).astype(np.int32)
        cv2.fillPoly(m, [P([(664, 322), (690, 316), (716, 322), (738, 338), (762, 352), (786, 380), (793, 413), (786, 446), (762, 474), (738, 488), (716, 504), (690, 510), (664, 504), (690, 494), (712, 476), (720, 452), (711, 438), (709, 413), (711, 388), (720, 374), (712, 350), (690, 332)])], 1.0); cv2.ellipse(m, tuple(P([(731, 413)])[0]), tuple(P([(14, 25)])[0]), 0, 0, 360, 0, -1)
        m = cv2.GaussianBlur(m, (0, 0), 4.5 * f) * c['beard']; gr = cv2.GaussianBlur(r.random((S, S)).astype(np.float32), (0, 0), .7); gr = np.clip((gr - .5) * 5 + .62, 0, 1); a = np.clip(m * (.45 + .65 * gr), 0, .93)[:, :, None]; x = x * (1 - a) + np.array([16, 20, 27], np.float32) * a
    if c.get('tattoo'):  # original line ornament on the upper arm
        m = np.zeros((S, S), np.uint8); q = lambda x_, y_: (int(x_ * f), int(y_ * f)); s = np.random.default_rng(c['tattoo'])
        for k in range(16):
            cx, cy = 60 + s.random() * 85, 108 + s.random() * 60; pts = [(cx + np.cos(a) * (4 + 14 * a / 7), cy + np.sin(a) * (3 + 9 * a / 7)) for a in np.linspace(0, 7.5, 26)]
            cv2.polylines(m, [np.array([q(*p) for p in pts], np.int32)], False, 255, max(1, int(1.7 * f)), cv2.LINE_AA)
        a = cv2.GaussianBlur(m, (0, 0), .8).astype(np.float32)[:, :, None] / 255 * .72; x = x * (1 - a) + np.array([52, 44, 38], np.float32) * a
    if c.get('lips'): m = np.zeros((S, S), np.float32); cv2.ellipse(m, (int(731 * f), int(413 * f)), (int(13 * f), int(22 * f)), 0, 0, 360, 1, -1); a = cv2.GaussianBlur(m, (0, 0), 3 * f)[:, :, None] * .4; x = x * (1 - a) + np.array([62, 48, 140], np.float32) * a
    return np.clip(x, 0, 255).astype(np.uint8)
def tint(rgb, col, mask, keep=.0):
    g = rgb.astype(np.float32) @ np.array([.114, .587, .299], np.float32); mu = np.median(g[mask > .5]) if (mask > .5).any() else 128; t = (g / max(mu, 1))[:, :, None] * hexc(col); t = np.clip(t, 0, 255); a = mask[:, :, None] * (1 - keep); return rgb * (1 - a) + t * a
def top_mask(m, pos, waist, S):  # which parts of the texture belong to the garment above the waist
    fu = m['fuvs']; n = len(m['texco']); par = np.arange(n)
    def root(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for q in fu:
        r = root(q[0])
        for k in q[1:]: par[root(k)] = r
    isl = np.array([root(q[0]) for q in fu]); y = pos[m['fvert']].mean(1)[:, 1]; M = np.zeros((S, S), np.uint8); uv = m['texco'].copy(); uv[:, 1] = 1 - uv[:, 1]
    for r in np.unique(isl):
        f = isl == r
        if y[f].mean() > waist: cv2.fillPoly(M, [(uv[q] * S).astype(np.int32) for q in fu[f]], 1)
    return cv2.dilate(M, np.ones((9, 9), np.uint8)).astype(np.float32)
def cloth(folder, name, o, S=1024):
    d = f'{DATA}/{folder}'; x = img(f'{d}/{name}_diffuse.png', S)[:, :, :3].astype(np.float32); top = o['mask']
    if o.get('logo'):  # remove the sample emblem and coloured piping
        hsv = cv2.cvtColor(x.astype(np.uint8), cv2.COLOR_BGR2HSV); m = (((hsv[:, :, 0] < 30) & (hsv[:, :, 1] > 90)) | (hsv[:, :, 1] < 110)).astype(np.uint8) & (cv2.erode(top, np.ones((13, 13))) > .5).astype(np.uint8); bg = cv2.dilate(m, np.ones((7, 7))); y = cv2.inpaint(x.astype(np.uint8), bg, 5, cv2.INPAINT_TELEA).astype(np.float32); x = np.where(top[:, :, None] > .5, y, x)
    if o.get('top'): x = tint(x, o['top'], top)
    if o.get('bottom'): x = tint(x, o['bottom'], 1 - top)
    if o.get('all'): x = tint(x, o['all'], np.ones((S, S), np.float32))
    ao = f'{d}/{name}_ao.png'
    if os.path.exists(ao): x *= (img(ao, S)[:, :, :1].astype(np.float32) / 255) ** .8
    if o.get('paint'): x = o['paint'](x, S)
    return np.clip(x, 0, 255).astype(np.uint8)
def police(word):
  def p(x, S):
    x = x.astype(np.uint8).copy(); f = S / 800; cv2.putText(x, word, (int(60 * f), int(170 * f)), cv2.FONT_HERSHEY_DUPLEX, 1.15 * f, (235, 235, 235), max(2, int(3 * f)), cv2.LINE_AA); return x
  return p
def number(n, col):
    def p(x, S):
        x = x.astype(np.uint8).copy(); f = S / 800; c = tuple(int(v) for v in hexc(col)); cv2.putText(x, n, (int(395 * f), int(165 * f)), cv2.FONT_HERSHEY_DUPLEX, 2.3 * f, c, max(2, int(6 * f)), cv2.LINE_AA); return x
    return p

# ---- the cast
CAST = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cast.json')))

class GLB:
    def __init__(s): s.j = dict(asset=dict(version='2.0', generator='heist-game character builder'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], textures=[], images=[], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], accessors=[], bufferViews=[], skins=[]); s.b = bytearray()
    def view(s, d, tgt=None):
        while len(s.b) % 4: s.b.append(0)
        v = dict(buffer=0, byteOffset=len(s.b), byteLength=len(d)); s.b += d
        if tgt: v['target'] = tgt
        s.j['bufferViews'].append(v); return len(s.j['bufferViews']) - 1
    def acc(s, a, typ, tgt=34962, norm=False):
        ct = {'f': 5126, 'H': 5123, 'B': 5121, 'I': 5125}[a.dtype.char if a.dtype.char != 'L' else 'I']; d = dict(bufferView=s.view(a.tobytes(), tgt), componentType=ct, count=len(a), type=typ)
        if typ == 'VEC3' and ct == 5126: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
        if norm: d['normalized'] = True
        s.j['accessors'].append(d); return len(s.j['accessors']) - 1
    def tex(s, im, fmt='.jpg', q=88):
        s.pics = getattr(s, 'pics', []); s.pics.append(im); ok, e = cv2.imencode(fmt, im, [cv2.IMWRITE_JPEG_QUALITY, q] if fmt == '.jpg' else [cv2.IMWRITE_PNG_COMPRESSION, 9]); s.j['images'].append(dict(bufferView=s.view(e.tobytes()), mimeType='image/jpeg' if fmt == '.jpg' else 'image/png')); s.j['textures'].append(dict(source=len(s.j['images']) - 1, sampler=0)); return len(s.j['textures']) - 1
    def mat(s, name, tex=None, nrm=None, rough=.8, mask=None, double=False, col=None, metal=0, ns=1):
        m = dict(name=name, pbrMetallicRoughness=dict(metallicFactor=metal, roughnessFactor=rough))
        if tex is not None: m['pbrMetallicRoughness']['baseColorTexture'] = dict(index=tex)
        if col: m['pbrMetallicRoughness']['baseColorFactor'] = [*col, 1]
        if nrm is not None: m['normalTexture'] = dict(index=nrm, scale=ns)
        if mask: m['alphaMode'] = 'MASK'; m['alphaCutoff'] = mask
        if double: m['doubleSided'] = True
        s.j['materials'].append(m); return len(s.j['materials']) - 1
    def save(s, p):
        s.j['buffers'] = [dict(byteLength=len(s.b))]; js = json.dumps(s.j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); s.b += b'\0' * (-len(s.b) % 4)
        open(p, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(s.b)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(s.b), b'BIN\0') + bytes(s.b))

def top4(w):
    i = np.argsort(-w, axis=1)[:, :4]; x = np.take_along_axis(w, i, 1); x /= x.sum(1, keepdims=True) + 1e-9; return i.astype(np.uint16), x.astype(np.float32)

def build(name, c):
    v = body(c); G = GLB(); feet = v[[i for f in np.where(np.isin(base['group'], BODY))[0] for i in base['fvert'][f]], 1].min(); parts = []; dele = set(); lift = .022
    off = np.array([0, -feet * .1 + lift, 0]); bodyf = np.isin(base['group'], BODY)
    for o in c['wear']:
        p = load_part(o['dir'], o['name']); d = p['d']
        if o.get('sleeveless'): arm = BW[:, [IDX[f'upperarm_{s}'] for s in 'lr'] + [IDX[f'clavicle_{s}'] for s in 'lr']].sum(1); d = {i for i in d if arm[i] < .22}
        dele |= d; parts.append((o, p))
    face = {} if c.get('lite') else faces(v); raw = []; fprims = []
    dv = np.zeros(NV, bool); dv[[i for i in dele if i < NV]] = True; fk = bodyf & ~dv[base['fvert']].all(1); prims = []
    def emit(m, wts, mat, morph=None):
        if c.get('lite'): raw.append((m, wts, mat)); return len(m['i'])
        j, w = top4(wts); (fprims if morph else prims).append(dict(**(dict(targets=[dict(POSITION=G.acc(((q - m['p']) * .1).astype(np.float32), 'VEC3')) for q in morph]) if morph else {}), attributes=dict(POSITION=G.acc((m['p'] * .1 + off).astype(np.float32), 'VEC3'), NORMAL=G.acc(m['n'].astype(np.float32), 'VEC3'), TEXCOORD_0=G.acc(m['uv'].astype(np.float32), 'VEC2'), JOINTS_0=G.acc(j, 'VEC4'), WEIGHTS_0=G.acc(w, 'VEC4')), indices=G.acc(m['i'].astype(np.uint16).reshape(-1), 'SCALAR', 34963), material=mat)); return len(m['i'])
    n = 0; m = mesh(base, v, fk); n += emit(m, BW[m['src']], G.mat('Skin', G.tex(skin(c), q=90), rough=.56), [q[m['src']] for q in face.values()] or None)
    def part(o, p, mat):
        nonlocal n
        pos = fit(p, v); r = p['r']; ii = r[:, :3].astype(int); ww = np.clip(r[:, 3:6], 0, 1); ww /= ww.sum(1, keepdims=True) + 1e-9; wt = (BW[ii] * ww[:, :, None]).sum(1); fc = None
        if o.get('grow'): mm = mesh(p['m'], pos); acc = np.zeros_like(pos); acc[mm['src']] = mm['n']; pos = pos + acc * o['grow']
        if o.get('sleeveless'): uvc = p['m']['texco'][p['m']['fuvs']].mean(1); fc = ~((uvc[:, 0] > .72) & (uvc[:, 1] > .60))
        q = mesh(p['m'], pos, fc); fm = [fit(p, x)[q['src']] for x in face.values()] if o.get('face') and face else None; n += emit(q, wt[q['src']], mat, fm)
    for o, p in parts:
        d = f"{DATA}/{o['dir']}"; nm = o['name']; nt = f'{d}/{nm}_normal.png'; part(o, p, G.mat(o.get('mat', nm), G.tex(cloth(o['dir'], nm, {**o, 'mask': top_mask(p['m'], fit(p, v), v[MH['joints']['pelvis____head']].mean(0)[1] + .1, 1024), 'paint': police(o['paint']) if isinstance(o.get('paint'), str) else number(*o['paint']) if isinstance(o.get('paint'), list) else None}), q=86), G.tex(img(nt, 512)[:, :, :3], q=84) if os.path.exists(nt) else None, rough=o.get('rough', .85), metal=o.get('metal', 0), double=True))
    def alpha(path, col=None, S=512, gain=1.0):
        x = img(path, S)
        if x.shape[2] == 3: x = np.dstack([x, np.full(x.shape[:2], 255, np.uint8)])
        y = x[:, :, :3].astype(np.float32)
        if col: g = y @ np.array([.114, .587, .299], np.float32); ref = np.percentile(g[x[:, :, 3] > 128], 80); y = np.clip(g / max(ref, 1), 0, 1.7)[:, :, None] * hexc(col)
        return np.dstack([np.clip(y, 0, 255), np.clip(x[:, :, 3].astype(np.float32) * gain, 0, 255)]).astype(np.uint8)
    e = load_part('eyes/low-poly', 'low-poly'); part({}, e, G.mat('Eyes', G.tex(img(f"{DATA}/eyes/materials/{c.get('eyes', 'brown')}_eye.png", 256)[:, :, :3], q=92), rough=.12))
    for kind, nm, col in (('eyebrows', c.get('brows', 'eyebrow001'), c.get('hair_col', '#17120f')), ('eyelashes', 'eyelashes01', '#0d0b0a')): part(dict(face=1), load_part(f'{kind}/{nm}', nm), G.mat(kind, G.tex(alpha(f'{DATA}/{kind}/{nm}/{nm}.png', col, 256, 1.3), '.png'), rough=.8, mask=.38, double=True))
    if c.get('hair'): h = c['hair']; part({}, load_part(f'hair/{h}', h), G.mat('Hair', G.tex(alpha(f'{DATA}/hair/{h}/{"afro" if h == "afro01" else h}_diffuse.png', c.get('hair_col', '#17120f'), 512, 1.25), '.png'), rough=.5, mask=.42, double=True))
    # skeleton
    B = skeleton(v, off); N = G.j['nodes']
    for b in B: N.append(dict(name=b['n'], translation=[float(x) for x in b['t']], rotation=[float(x) for x in b['r']]))
    for k, b in enumerate(B):
        if b['p']: N[IDX[b['p']]].setdefault('children', []).append(k)
    # accessories follow the head
    H = next(b for b in B if b['n'] == 'head'); HR = H['inv'][:3, :3]
    def gear(verts, tris, mat):
        global _
        verts = np.array(verts, float); w = np.zeros((len(verts), len(BN))); w[:, IDX['head']] = 1; tris = np.array(tris); nn = np.zeros_like(verts); a, b, c_ = (verts[tris[:, k]] for k in range(3)); fn = np.cross(b - a, c_ - a)
        for k in range(3): np.add.at(nn, tris[:, k], fn)
        nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9; emit(dict(p=(verts - off) * 10, n=nn, uv=np.zeros((len(verts), 2)), i=tris, src=None), w, mat)
    headv = v[base['fvert'][bodyf].reshape(-1)] * .1 + off; hv = headv[headv[:, 1] > H['w'][1] + .02]; top = hv[:, 1].max(); wide = hv[(hv[:, 1] > top - .10)]; hw = np.abs(wide[:, 0]).max(); zf, zb = wide[:, 2].max(), wide[:, 2].min(); cz = (zf + zb) / 2; hd = (zf - zb) / 2
    eye = fit(e, v) * .1 + off; ey = eye[:, 1].mean(); ez = eye[:, 2].max(); ex = np.abs(eye[:, 0]).mean()
    if c.get('glasses'):
        V, F = [], []
        def tube(pts, r):
            s0 = len(V); pts = np.array(pts); 
            for q, p in enumerate(pts):
                d = pts[min(q + 1, len(pts) - 1)] - pts[max(q - 1, 0)]; d /= np.linalg.norm(d); u = np.cross(d, [0, 1, .3]); u /= np.linalg.norm(u); w_ = np.cross(d, u); V.extend([p + (u * np.cos(a) + w_ * np.sin(a)) * r for a in np.arange(6) * np.pi / 3])
            for q in range(len(pts) - 1):
                for k in range(6): a = s0 + q * 6 + k; b = s0 + q * 6 + (k + 1) % 6; F.extend([[a, a + 6, b], [b, a + 6, b + 6]])
        for s in (-1, 1): tube([[s * ex + .0275 * np.cos(a), ey + .0205 * np.sin(a) - .002, ez + .0165 - abs(s * ex + .0275 * np.cos(a)) * .08] for a in np.linspace(0, 2 * np.pi, 25)], .0017); tube([[s * (ex + .027), ey + .004, ez + .011], [s * (hw - .002), ey + .006, ez - .02], [s * (hw + .003), ey + .004, cz - .0], [s * (hw - .001), ey - .022, cz - .022]], .0016)
        tube([[-ex + .027, ey + .003, ez + .0165], [0, ey + .008, ez + .021], [ex - .027, ey + .003, ez + .0165]], .0017); gear(V, F, G.mat('Glasses', rough=.3, metal=.6, col=[.03, .03, .035]))
    if c.get('cap') or c.get('mask'):
        V, F = [], []; A = 40; rings = [(0, 1.035), (.25, 1.05), (.5, 1.035), (.72, .93), (.88, .72), (.97, .42), (1, .02)] if c.get('cap') else None
        if c.get('cap'):
            y0 = top - .082
            for h, r in rings: V.extend([[np.cos(a) * hw * r * 1.03, y0 + h * .1, cz + np.sin(a) * hd * r * 1.04] for a in np.arange(A) * 2 * np.pi / A])
            for q in range(len(rings) - 1):
                for k in range(A): a = q * A + k; b = q * A + (k + 1) % A; F.extend([[a, a + A, b], [b, a + A, b + A]])
            s0 = len(V); fr = -1 if c['cap'].get('back') else 1; an = np.linspace(.42, np.pi - .42, 15)
            for lift_, rr in ((.0, 1.05), (-.012, 1.45), (-.02, 1.66)): V.extend([[np.cos(a) * hw * (1.05 + (rr - 1.05) * .5), y0 + .012 + lift_ + .012 * np.sin(a), cz + fr * np.sin(a) * hd * rr] for a in an])
            for q in range(2):
                for k in range(14): a = s0 + q * 15 + k; F.extend([[a, a + 1, a + 15], [a + 1, a + 16, a + 15], [a, a + 15, a + 1], [a + 1, a + 15, a + 16]])
            col = hexc(c['cap']['col'])[::-1] / 255; gear(V, F, G.mat('Cap', rough=.9, col=[float(x) ** 2.2 for x in col], double=True))
    if c.get('balaclava'):
        ff = base['fvert']; hdw = BW[:, IDX['head']] + BW[:, IDX['neck_01']]; vm = v * .1 + off; cen = vm[ff].mean(1); sel = bodyf & (hdw[ff].min(1) > .55); hole = (np.abs(cen[:, 1] - ey) < .019) & (np.abs(cen[:, 0]) < .062) & (cen[:, 2] > ez - .045); inn = (cen[:, 2] < ez - .0) & (np.abs(cen[:, 0]) < .03) & (cen[:, 1] < ey - .03) & (cen[:, 1] > ey - .1) & (cen[:, 2] > cz) & False; sel &= ~hole & ~inn
        q = mesh(base, v, sel); acc = np.zeros_like(v); acc[q['src']] = q['n']; q = mesh(base, v + acc * .055, sel); emit(q, BW[q['src']], G.mat('Balaclava', rough=.95, col=[.008, .008, .009], double=True))
    inv = np.stack([b['inv'].T for b in B]).astype(np.float32).reshape(-1, 16); G.j['skins'].append(dict(joints=list(range(len(B))), skeleton=0, inverseBindMatrices=G.acc(inv, 'MAT4', None))); 
    if c.get('lite'):  # one mesh, one picture: cheap enough for a crowd
        A = np.zeros((1024, 1024, 4), np.uint8); P, NN, UV, JJ, WW, II = [], [], [], [], [], []; big, small, k0 = 0, 0, 0
        for m_, w_, mt in raw:
            M_ = G.j['materials'][mt]; ti = M_['pbrMetallicRoughness'].get('baseColorTexture'); im = G.pics[ti['index']] if ti else np.full((8, 8, 3), 0, np.uint8) + (np.array(M_['pbrMetallicRoughness'].get('baseColorFactor', [.02] * 4)[2::-1]) ** (1 / 2.2) * 255).astype(np.uint8)
            if M_['name'] in ('Skin',) or (big < 2 and im.shape[0] >= 1024): x0, y0, z = big * 512, 0, 512; big += 1
            else: x0, y0, z = small % 4 * 256, 512 + small // 4 * 256, 256; small += 1
            t_ = cv2.resize(im, (z, z), interpolation=cv2.INTER_AREA); t_ = t_ if t_.shape[2] == 4 else np.dstack([t_, np.full((z, z), 255, np.uint8)]); A[y0:y0 + z, x0:x0 + z] = t_; j_, q_ = top4(w_); P.append(m_['p'] * .1 + off); NN.append(m_['n']); UV.append((np.clip(m_['uv'], .004, .996) * z + [x0, y0]) / 1024); JJ.append(j_); WW.append(q_); II.append(m_['i'] + k0); k0 += len(m_['p'])
        G.j['materials'], G.j['textures'], G.j['images'] = [], [], []; prims.append(dict(attributes=dict(POSITION=G.acc(np.concatenate(P).astype(np.float32), 'VEC3'), NORMAL=G.acc(np.concatenate(NN).astype(np.float32), 'VEC3'), TEXCOORD_0=G.acc(np.concatenate(UV).astype(np.float32), 'VEC2'), JOINTS_0=G.acc(np.concatenate(JJ), 'VEC4'), WEIGHTS_0=G.acc(np.concatenate(WW), 'VEC4')), indices=G.acc(np.concatenate(II).astype(np.uint32).reshape(-1), 'SCALAR', 34963), material=G.mat('Person', G.tex(A, '.png'), rough=.8, mask=.4, double=True)))
    G.j['meshes'].append(dict(name=name, primitives=prims)); N.append(dict(name=name + '_mesh', mesh=0, skin=0)); kids = [len(N) - 1]
    if fprims: G.j['meshes'].append(dict(name=name + '_face', primitives=fprims, weights=[0] * len(FACE), extras=dict(targetNames=list(FACE)))); N.append(dict(name=name + '_face', mesh=1, skin=0)); kids.append(len(N) - 1)
    N.append(dict(name=name, children=[0, *kids], extras=dict(hip=float(next(b for b in B if b['n'] == 'pelvis')['w'][1]), height=float(top), eye=float(ey)))); G.j['scenes'][0]['nodes'] = [len(N) - 1]
    G.save(f'{OUT}/{name}.glb'); print(f"{name:9s} tris {n:6d}  height {top:.2f} m  hip {next(b for b in B if b['n'] == 'pelvis')['w'][1]:.3f}  {os.path.getsize(f'{OUT}/{name}.glb') / 1e6:.2f} MB")

for k, c in CAST.items():
    if not ONLY or k in ONLY: build(k, c)
