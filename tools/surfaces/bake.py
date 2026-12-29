#!/usr/bin/env python3
"""Pictures for the road and kerb surfaces, made from scratch (no photos). Both tile.
asphalt.webp  0.60 m across: R how light the stone or binder is, G height, B how warm the stone is.
concrete.webp 1.50 m across: R tone, G height (pits, trowel marks, sand), B where paint lets go first.
usage: bake.py"""
import numpy as np, pathlib
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
OUT = pathlib.Path(__file__).resolve().parents[2] / 'assets/surfaces'; S = 1024
def noise(rng, f, S=S):
    """smooth noise that tiles, f cells across, 0..1"""
    g = rng.random((f, f)); y, x = np.mgrid[0:S, 0:S] * f / S; return map_coordinates(g, [y, x], order=3, mode='grid-wrap').clip(0, 1)
def fbm(rng, f, n=4):
    a = np.zeros((S, S)); w = 0; k = 1.0
    for i in range(n):
        if f * 2 ** i > S // 2: break
        a += noise(rng, f * 2 ** i) * k; w += k; k *= .55
    return a / w
def asphalt():
    rng = np.random.default_rng(41); px = 600 / S      # mm per pixel
    fine = gaussian_filter(rng.random((S, S)), .8, mode='wrap'); fine = (fine - fine.mean()) / fine.std()
    H = .26 + .05 * fbm(rng, 24) + .030 * fine; A = .17 + .05 * fbm(rng, 40) + .030 * fine; W = np.full((S, S), .45); occ = np.zeros((S, S), bool)
    for d0, d1, tries, gap in ((10, 15, 5200, 1.0), (6.5, 10, 14000, .8), (3.6, 6.5, 42000, .5), (1.8, 3.6, 90000, .3)):
        for _ in range(tries):
            r = rng.uniform(d0, d1) / 2 / px; cx, cy = rng.random(2) * S; n = int(np.ceil(r * 1.45)) + 1; ix = np.arange(int(cx) - n, int(cx) + n + 1); iy = np.arange(int(cy) - n, int(cy) + n + 1)
            wx, wy = ix % S, iy % S
            if occ[int(cy) % S, int(cx) % S]: continue
            X, Y = np.meshgrid(ix - cx, iy - cy); t = rng.random() * 6.283; e = rng.uniform(.72, 1.0); u = (X * np.cos(t) + Y * np.sin(t)); v = (-X * np.sin(t) + Y * np.cos(t)) / e
            k = rng.integers(5, 8); an = (np.arange(k) + rng.uniform(-.32, .32, k)) * 6.283 / k; di = rng.uniform(.80, 1.08, k) * r; D = np.max(u[..., None] * np.cos(an) + v[..., None] * np.sin(an) - di, axis=-1)      # crushed stone: a polygon, broken faces
            ins = D < 0; W0 = np.ix_(wy, wx)
            if (occ[W0] & (D < gap / px)).any(): continue
            bev = np.clip(-D / max(1.4, r * .34), 0, 1); top = rng.uniform(.62, .98) if d0 > 3 else rng.uniform(.45, .75); tx, ty = rng.normal(0, .10, 2) / r
            h = H[W0]; hs = .30 + (top - .30) * bev ** .6 + (X * tx + Y * ty) * bev; H[W0] = np.where(ins, np.maximum(h, hs + .02 * fine[W0]), h)
            q = rng.random(); tone = rng.uniform(.30, .42) if q < .30 else rng.uniform(.42, .60) if q < .84 else rng.uniform(.62, .86); warm = np.clip(rng.normal(.45, .17), 0, 1)
            # some tar stays on the stone, least on the high ones
            film = np.clip(noise0[W0] * 1.5 - .55 + (.80 - top) * .7, 0, .75); ton = (tone * (.80 + .20 * bev) + .035 * fine[W0]) * (1 - film) + .17 * film
            A[W0] = np.where(ins, ton, A[W0]); W[W0] = np.where(ins, warm, W[W0]); occ[W0] |= ins
    # dust in the low places, soft shade round the stones
    ao = np.clip((gaussian_filter(H, 3, mode='wrap') - H) * 2.2, 0, .45); A = A * (1 - ao); return np.stack([A, H, W], -1), occ.mean()
def concrete():
    rng = np.random.default_rng(77); g = gaussian_filter(rng.random((S, S)), .7, mode='wrap'); g = (g - g.mean()) / g.std(); c = fbm(rng, 5, 6); f = fbm(rng, 34, 4)
    y, x = np.mgrid[0:S, 0:S]; brush = gaussian_filter(rng.random((S, S)), (.8, 26), mode='wrap'); brush = (brush - brush.mean()) / brush.std()
    H = .55 + .10 * (f - .5) + .030 * g + .035 * brush; A = .62 + .34 * (c - .5) + .16 * (f - .5) + .030 * g + .018 * brush
    for r0, r1, n in ((1.0, 2.2, 5200), (2.2, 4.5, 700), (4.5, 9, 60)):      # air holes and broken-out spots
        for _ in range(n):
            r = rng.uniform(r0, r1); cx, cy = rng.random(2) * S; m = int(r * 1.8) + 2; ix = np.arange(int(cx) - m, int(cx) + m + 1); iy = np.arange(int(cy) - m, int(cy) + m + 1); X, Y = np.meshgrid(ix - cx, iy - cy); a = np.arctan2(Y, X); rr = np.hypot(X, Y) / (r * (1 + .18 * np.sin(a * 3 + rng.random() * 6) + .12 * np.sin(a * 5 + rng.random() * 6)))
            d = np.clip((1.15 - rr) / .45, 0, 1); W0 = np.ix_(iy % S, ix % S); H[W0] -= d * rng.uniform(.18, .40); A[W0] *= 1 - d * rng.uniform(.25, .55)
    chip = np.clip(.5 + (fbm(rng, 9, 6) - .5) * 2.3 + .05 * g, 0, 1); return np.stack([A, H, chip], -1)
if __name__ == '__main__':
    noise0 = fbm(np.random.default_rng(5), 60, 3); OUT.mkdir(parents=True, exist_ok=True)
    a, cov = asphalt(); c = concrete()
    for n, im in (('asphalt', a), ('concrete', c)):
        im = (im.clip(0, 1) * 255 + .5).astype('uint8'); Image.fromarray(im).save(OUT / (n + '.webp'), quality=86, method=6); print(n, 'mean', im.reshape(-1, 3).mean(0).round(1), (OUT / (n + '.webp')).stat().st_size)
    print('stone cover', round(float(cov), 3))
