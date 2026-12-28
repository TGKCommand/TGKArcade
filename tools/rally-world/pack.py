#!/usr/bin/env python3
"""Packs the baked pictures and shapes into assets/rally-world/. usage: pack.py <bake folder> <folder of the Poly Haven originals>
All originals are CC0 scans from Poly Haven. The baking steps are in bake/ (trees, plants, solids). The game never loads an original: a fir of 4 million triangles becomes about 150 flat branches and one small picture."""
import glob, sys, json, pickle, base64, pathlib, numpy as np, cv2
B, S = sys.argv[1], sys.argv[2]; O = pathlib.Path(__file__).resolve().parents[2] / 'assets/rally-world'; O.mkdir(parents=True, exist_ok=True)
def webp(n, rgba, q):
    im = cv2.cvtColor(rgba, cv2.COLOR_RGBA2BGRA if rgba.shape[2] == 4 else cv2.COLOR_RGB2BGR); cv2.imwrite(str(O / n), im, [cv2.IMWRITE_WEBP_QUALITY, q]); print(n, rgba.shape, (O / n).stat().st_size // 1024, 'KB')
def tint(a, m, sat=1.0):
    f = a[..., :3].astype(np.float32); g = f.mean(2, keepdims=True); a = a.copy(); a[..., :3] = np.clip((g + (f - g) * sat) * np.array(m, np.float32), 0, 255); return a
d = np.load(B + '/trees_all.npz'); imp, bra = d['imp'].copy(), np.concatenate([d['bra'], np.zeros((256, 2048, 4), np.uint8)])
def pine(a):      # the pine scan is an old, brown-needled tree: bring the needles back to green, leave the bark
    f = a[..., :3].astype(np.float32); grn = np.clip((f[..., 1] - f[..., 0] + 14) / 16, 0, 1)[..., None]; a[..., :3] = np.clip(f * (1 - grn) + f * np.array([.86, 1.13, .88], np.float32) * grn, 0, 255)
for k in range(9): r, c = divmod(k, 8); pine(imp[r*512:(r+1)*512, c*256:(c+1)*256])
pine(bra[:256])
def bark(k, f, m, box=(0, 0, 1024, 512)):
    im = cv2.cvtColor(cv2.imread(f), cv2.COLOR_BGR2RGB); im = np.rot90(im)[box[1]:box[3], box[0]:box[2]]; im = tint(cv2.resize(np.ascontiguousarray(im), (512, 256), interpolation=cv2.INTER_AREA), m, .9); r, c = divmod(k, 4); bra[r*256:(r+1)*256, c*512:(c+1)*512] = np.dstack([im, np.full((256, 512), 255, np.uint8)])
bark(16, S + '/pine_tree_01/1k/textures/pine_tree_01_bark_diff_1k.jpg', (1.1, 1.05, 1.0)); bark(17, S + '/fir_tree_01/1k/textures/fir_tree_01_bark_diff_1k.jpg', (1.05, 1.0, .95)); bark(18, S + '/fir_tree_01/1k/textures/fir_tree_01_bark_diff_1k.jpg', (1.75, 1.72, 1.66))
for a in (imp, bra[:1024]): a[..., :3] = np.clip(a[..., :3] * np.array([1.06, 1.0, .82], np.float32), 0, 255)
webp('trees_far.webp', imp, 82); webp('branches.webp', bra, 84); webp('plants.webp', np.load(B + '/plants.npz')['p'], 82)
# ---- ground: seven layers, 1024 px, colour in one file each, three heights to a file ----
L = [('stony_dirt_path', (1.80, 1.76, 1.68), .5), ('rocks_ground_01', (.72, .66, .58), .9), ('brown_mud_dry', (.86, .84, .82), .72), ('forest_leaves_02', (.70, .66, .62), .6), ('forrest_ground_01', (.56, .58, .46), .62), ('brown_mud_02', (1.0, .95, .88), .8), ('aerial_rocks_02', (.62, .64, .68), .6)]
H = []
def pic(n, *kinds): return next(f for k in kinds for f in glob.glob(f'{S}/{n}/1k/*_{k}_1k.jpg'))      # (the older scans name their files differently)
def flat(im, k=.75):      # take out what is broad and uneven, so a tile that repeats does not show
    f = im.astype(np.float32); w = np.concatenate([np.concatenate([f, f, f], 1)] * 3, 0)[512:-512, 512:-512]; lo = cv2.GaussianBlur(cv2.resize(w, (256, 256), interpolation=cv2.INTER_AREA), (0, 0), 14); lo = cv2.resize(lo, (2048, 2048), interpolation=cv2.INTER_CUBIC)[512:1536, 512:1536]; return np.clip(f - k * (lo - f.reshape(-1, f.shape[2] if f.ndim == 3 else 1).mean(0).reshape((1, 1, -1) if f.ndim == 3 else (1, 1))), 0, 255)
for k, (n, m, s) in enumerate(L):
    im = cv2.cvtColor(cv2.imread(pic(n, 'diff', 'diffuse', 'col')), cv2.COLOR_BGR2RGB); im = flat(im, .8 if k < 5 else .5); im = tint(im, m, s)
    if k == 0: g = im.mean((0, 1)); im = np.clip(g + (im - g) * .62, 0, 255)      # (its dark gaps read as black dots from the driver's seat)
    im = im.astype(np.uint8); webp(f'ground{k}.webp', im, 78)
    h = cv2.imread(pic(n, 'disp', 'height', 'bump'), 0).astype(np.float32); h -= cv2.GaussianBlur(h, (0, 0), 40) * .7; a, b = np.quantile(h, [.01, .99]); H.append(np.clip((h - a) / (b - a) * 255, 0, 255).astype(np.uint8))
H += [H[0], H[0]]
for k in range(3): webp(f'height{k}.webp', np.dstack(H[k*3:k*3+3]), 80)
# ---- rocks, stumps, trunks, roots: one picture for all ----
out, tex = pickle.load(open(B + '/solid.pkl', 'rb')); A = np.zeros((1536, 2048, 3), np.uint8)
for k, t in enumerate(tex):
    im = cv2.cvtColor(cv2.imread(t), cv2.COLOR_BGR2RGB).astype(np.float32); ao = cv2.imread(t.replace('_diff_', '_arm_')); ao = 1. if ao is None else cv2.cvtColor(ao, cv2.COLOR_BGR2RGB)[..., :1].astype(np.float32) / 255; im = im * (.35 + .65 * ao); n = pathlib.Path(t).name
    if 'boulder' in n: im = tint(im, (.86, .92, .98), .55)
    if 'rock_moss' in n: im = tint(im, (.92, .95, .95), .75)
    if 'root_cluster' in n: im = tint(im, (.62, .72, .74), .7)
    r, c = divmod(k, 4); A[r*512:(r+1)*512, c*512:(c+1)*512] = cv2.resize(np.clip(im, 0, 255), (512, 512), interpolation=cv2.INTER_AREA)
webp('things.webp', A, 80)
V, I, M = [], [], []; v0 = i0 = 0
for o in out:
    v = o['v']; r, c = divmod(o['t'], 4); u = np.clip(v[:, 6] % 1.0001, .004, .996); w = np.clip(v[:, 7] % 1.0001, .004, .996); q = np.zeros((len(v), 8), np.int16); q[:, :3] = np.round(v[:, :3] * 5000); q[:, 3:6] = np.round(v[:, 3:6] * 32000); q[:, 6] = np.round((c + u) / 4 * 32000); q[:, 7] = np.round((r + w) / 3 * 32000)
    V.append(q); I.append(o['x']); M.append([o['n'], v0, len(v), i0, len(o['x']), [round(float(x), 2) for x in o['sz']]]); v0 += len(v); i0 += len(o['x'])
T = json.load(open(B + '/trees_all.json')); P = json.load(open(B + '/plants.json'))
js = '/* baked from CC0 scans (Poly Haven): see tools/rally-world/pack.py */\nwindow.TGKRWData = ' + json.dumps(dict(trees=T['trees'], tiles=T['tiles'], plants=P, things=M, v=base64.b64encode(np.concatenate(V).tobytes()).decode(), x=base64.b64encode(np.concatenate(I).astype(np.uint16).tobytes()).decode()), separators=(',', ':')) + ';\n'
(O / 'data.js').write_text(js); print('data.js', len(js) // 1024, 'KB')
