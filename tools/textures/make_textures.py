# Builds the tiling surface textures in public/assets/textures.
# Each surface has a colour picture (_c) and a data picture (_n): red and green = bumps, blue = roughness.
# Photo sources are in src/ (CC0, see CREDITS.md). Concrete, snow, gravel, plaster and noise are generated here.
# Usage: python3 tools/textures/make_textures.py     (needs numpy, scipy and pillow)
import os, numpy as np
from PIL import Image
from scipy import ndimage as nd
H = os.path.dirname(os.path.abspath(__file__)); S = H + '/src/'; O = H + '/../../public/assets/textures/'; os.makedirs(O, exist_ok=True)
rs = np.random.RandomState
load = lambda f: np.asarray(Image.open(S + f)).astype(np.float32) / 255
def save(n, a, q=84): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(O + n + '.webp', quality=q, method=6); print(n, a.shape[:2], os.path.getsize(O + n + '.webp') // 1024, 'KB')
def resize(a, n): return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((n, n), Image.LANCZOS)).astype(np.float32) / 255
def spectral(n, seed, beta, lo=1, hi=1e9):  # tileable noise with a power-law spectrum, 0..1
    f = np.fft.fftfreq(n) * n; r = np.hypot(*np.meshgrid(f, f)); a = np.where((r >= lo) & (r <= hi), 1 / np.maximum(r, 1) ** beta, 0)
    x = np.real(np.fft.ifft2(np.fft.fft2(rs(seed).randn(n, n)) * a)); x -= x.mean(); x /= x.std(); return np.clip(.5 + x * .19, 0, 1)
def bumps(h, k):  # height to normal.xy in 0..1
    return np.stack([.5 - (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k, .5 + (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k], -1)
def data(h, k, rough): return np.dstack([bumps(h, k), rough])
blur = lambda a, s: nd.gaussian_filter(a, s, mode='wrap')

# asphalt: photo colour, bumps from its own brightness (stones are lighter, cracks darker)
c = load('asphalt_02_diff_1k.jpg')[..., :3]; r = load('asphalt_02_rough_1k.jpg'); r = r[..., 0] if r.ndim == 3 else r; g = c.mean(-1); flat = g - blur(g, 60)
save('asphalt_c', np.clip(c + (blur(g, 90).mean() - blur(g, 90))[..., None], 0, 1), 86); save('asphalt_n', data(blur(flat, .7) + blur(flat, 3) * 1.5, 3.2, np.clip(r, 0, 1)), 80)
# cliff rock and grass from ambientCG (colour + height, normal + roughness)
for n, f, s in (('rock', 'rock023', 1024), ('grass', 'ground037', 1024)):
    a, b = load(f + '_alb_ht.png'), load(f + '_nrm_rgh.png'); save(n + '_c', resize(a[..., :3], s), 82); save(n + '_n', resize(np.dstack([b[..., 0], b[..., 1], b[..., 3]]), s), 78)
# concrete: stains, pin holes, fine sand
n = 1024; big = spectral(n, 1, 1.7, 1); fine = spectral(n, 2, .35, 40); mid = spectral(n, 3, 1.1, 6); u = rs(4).rand(n, n); pit = blur((u > .99955).astype(np.float32), 1.5) * 9; pit = np.clip(pit, 0, 1)
streak = nd.gaussian_filter1d(spectral(n, 6, .9, 8), 60, axis=0, mode='wrap'); streak = (streak - streak.mean()) / streak.std()
t = .66 + (big - .5) * .20 + (fine - .5) * .10 + (mid - .5) * .10 + streak * .018 - pit * .22; save('concrete_c', np.dstack([t * 1.0, t * .985, t * .95]), 82); save('concrete_n', data(fine * .05 + mid * .12 - pit * .5, 3.5, np.clip(.86 + (mid - .5) * .2, 0, 1)), 76)
# plaster for old houses: trowel marks and hairline cracks
m = 512; a = spectral(m, 11, 1.4, 2); b = spectral(m, 12, .5, 30); cr = np.abs(spectral(m, 13, 1.5, 2) - .5); cr = np.clip(1 - cr * 70, 0, 1) * (spectral(m, 14, 1.8, 1) > .62)
t = .86 + (a - .5) * .16 + (b - .5) * .07 - blur(cr, .6) * .28; save('plaster_c', np.dstack([t, t * .985, t * .96]), 82); save('plaster_n', data(a * .25 + b * .05 - cr * .3, 3, .9 + (b - .5) * .1), 84)
# snow: wind ripples, soft lumps and glitter grains
lump = spectral(m, 21, 1.9, 2); grain = spectral(m, 22, .1, 60); y = np.arange(m)[:, None] / m; rip = .5 + .5 * np.sin(2 * np.pi * (y * 14 + (spectral(m, 23, 2, 1) - .5) * 3.2)); gl = (rs(25).rand(m, m) > .996).astype(np.float32)
save('snow_n', data(lump * 1.6 + rip * .10 * lump + grain * .05, 3.4, np.clip(.82 - blur(gl, .5) * 1.4 + (grain - .5) * .1, 0, 1)), 80)
# gravel: thousands of small stones laid on top of each other
def stones(n, count, r0, r1, seed):
    r = rs(seed); h = np.zeros((n, n), np.float32); col = np.full((n, n, 3), .16, np.float32)
    for i in range(count):
        s = r.uniform(r0, r1); w = int(s * 1.5) + 2; yy, xx = np.mgrid[-w:w + 1, -w:w + 1].astype(np.float32); th = r.uniform(0, np.pi); e = r.uniform(.6, 1); X = xx * np.cos(th) + yy * np.sin(th); Y = (yy * np.cos(th) - xx * np.sin(th)) / e
        k = r.uniform(2.2, 3.4); d = (np.abs(X) ** k + np.abs(Y) ** k) ** (1 / k) / s; dome = np.clip(1 - d ** 3, 0, 1); z = r.uniform(.2, .75) + dome * .34 + (X * r.uniform(-.2, .2) + Y * r.uniform(-.2, .2)) / s * .4; cy, cx = r.randint(n), r.randint(n); iy = (np.arange(-w, w + 1) + cy) % n; ix = (np.arange(-w, w + 1) + cx) % n; G = np.ix_(iy, ix)
        on = (d < 1) & (z > h[G]); h[G] = np.where(on, z, h[G]); b = r.uniform(.34, .72); tint = np.array([1 + r.uniform(-.04, .08), 1, 1 - r.uniform(-.03, .08)]); q = col[G]; q[on] = b * tint; col[G] = q
    return h, col
h, col = stones(m, 5200, 7, 17, 31); f = spectral(m, 32, .4, 40)[..., None]; ao = np.clip(.45 + (h - blur(h, 7)) * 2.2 + .45, .3, 1.15)[..., None]; save('gravel_c', col * ao * (.85 + f * .3), 82); save('gravel_n', data(blur(h, .8), 2.6, np.full((m, m), .9, np.float32)), 86)
# noise for wet patches, stains and drifts: four different sizes and patterns
save('noise', np.dstack([spectral(m, 41, 1.55, 2), spectral(m, 42, 1.2, 4), spectral(m, 43, .15, 40)]), 92)
