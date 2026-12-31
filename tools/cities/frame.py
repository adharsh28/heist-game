# The game's coordinates in Python: the same bent grid as public/js/road.js. s = metres along the main road, x = metres to its right.
import json, math, os
import numpy as np
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(HERE, '..', '..', 'public', 'assets', 'data')
# where the zero point of each route lies: longitude, latitude, metres per degree
def route(n, lat): lo, la = json.load(open(os.path.join(HERE, '..', 'routes', n + '.json')))[0]; return lo, la, 111320 * math.cos(math.radians(lat)), 111132
PLACES = {'dubai': ('route_dubai', lambda: (55.38344, 25.2463, 111320 * math.cos(math.radians(25.2)), 111132)), 'london': ('route_london', lambda: route('london', 51.5)), 'monaco': ('route_monaco', lambda: route('monaco', 43.72)), 'alps': ('route_alps', lambda: route('alps', 46.95)), 'mumbai': ('route', lambda: (72.81494439, 18.94973282, 111320 * math.cos(math.radians(18.98)) * .99731654, 111132 * 1.00442717))}
def headings(P):
    n = len(P); H = np.arctan2(*(P[np.minimum(n - 1, np.arange(n) + 1)] - P[np.maximum(0, np.arange(n) - 1)]).T); return np.unwrap(H)
def mean(l, w):
    n = len(l); c = np.vstack([np.zeros((1, 2)), np.cumsum(l, 0)]); k = np.minimum(np.minimum(w, np.arange(n)), n - 1 - np.arange(n)); i = np.arange(n); return (c[i + k + 1] - c[i - k]) / (2 * k + 1)[:, None]
class Frame:
    def __init__(f, place):
        r, z = PLACES[place]; j = json.load(open(os.path.join(DATA, r + '.json'))); f.place = place; f.lo, f.la, f.kx, f.ky = z(); f.d = j['step']; f.len = j['len']; f.m = j['marks']; P = f.P = np.array(j['pts'], float); n = f.n = len(P); f.H = headings(P); S = f.S = mean(P, 30); f.SH = headings(S)
        N = np.c_[-np.cos(f.SH), np.sin(f.SH)]; o = np.maximum(0, ((P - S) * N).sum(1)); I = np.clip(np.arange(n)[:, None] + np.arange(-14, 15), 0, n - 1); M = o[I].max(1); E = M[I].sum(1) / 29; f.T = mean(S + N * E[:, None], 18); f.TH = headings(f.T)
    def world(f, lon, lat): return np.c_[-(np.asarray(lon) - f.lo) * f.kx, (np.asarray(lat) - f.la) * f.ky]
    def at(f, s, x):
        s = np.asarray(s, float); x = np.asarray(x, float); q = np.clip(s / f.d, 0, f.n - 1.001); i = np.floor(q).astype(int); t = (q - i)[:, None]; L = lambda A: A[i] * (1 - t) + A[i + 1] * t; l = lambda A: A[i] * (1 - t[:, 0]) + A[i + 1] * t[:, 0]
        h = l(f.H); o = L(f.P) + np.c_[-np.cos(h) * x, np.sin(h) * x]; k = np.clip((np.abs(x) - 24) / 70, 0, 1); w = x > 0; g = np.where(w, l(f.TH), l(f.SH)); C = np.where(w[:, None], L(f.T), L(f.S)) + np.c_[-np.cos(g) * x, np.sin(g) * x]; e = (k * k * (3 - 2 * k))[:, None]; return o * (1 - e) + C * e
    def grid(f, x0, x1, ds=10, dx=5):  # for the way back from the world to the road
        f.gs = np.arange(0, f.len + .1, ds); f.gx = np.arange(x0, x1 + .1, dx); S, X = np.meshgrid(f.gs, f.gx, indexing='ij'); W = f.at(S.ravel(), X.ravel()); f.G = W.reshape(len(f.gs), len(f.gx), 2)
        a = np.gradient(f.G, axis=0) / ds; b = np.gradient(f.G, axis=1) / dx; f.scale = np.hypot(a[..., 0], a[..., 1]); f.det = a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]; f.lean = np.abs((a * b).sum(-1)) / f.scale / np.hypot(b[..., 0], b[..., 1]); f.tree = cKDTree(W); f.SX = np.c_[S.ravel(), X.ravel()]
    def back(f, W, near=None):  # world -> (s, x), by a few steps of Newton from the nearest point of the grid
        W = np.asarray(W, float).reshape(-1, 2); d, i = f.tree.query(W, k=6); c = f.SX[i]; j = np.argmin(d + np.abs(c[..., 1]) * .002, 1); q = c[np.arange(len(W)), j].copy()
        if near is not None: q = np.array(near, float).reshape(-1, 2).copy()
        for _ in range(7):
            p = f.at(q[:, 0], q[:, 1]); a = (f.at(q[:, 0] + .5, q[:, 1]) - f.at(q[:, 0] - .5, q[:, 1])); b = (f.at(q[:, 0], q[:, 1] + .5) - f.at(q[:, 0], q[:, 1] - .5)); e = W - p; D = a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]; D = np.where(np.abs(D) < .05, .05, D); q += np.clip(np.c_[(e[:, 0] * b[:, 1] - e[:, 1] * b[:, 0]) / D, (a[:, 0] * e[:, 1] - a[:, 1] * e[:, 0]) / D], -20, 20)
        e = np.hypot(*(f.at(q[:, 0], q[:, 1]) - W).T); return q, e
