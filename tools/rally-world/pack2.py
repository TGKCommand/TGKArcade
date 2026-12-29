#!/usr/bin/env python3
"""Packs what the other countries need: more grounds, snow-covered conifers, broadleaf trees and aloes, dry and farm plants, dry-country rocks. usage: pack2.py <bake folder> <originals>. All originals are CC0 scans (Poly Haven)."""
import glob, sys, json, pickle, base64, pathlib, numpy as np, cv2
B, S = sys.argv[1], sys.argv[2]; O = pathlib.Path(__file__).resolve().parents[2] / 'assets/rally-world'; tot = 0
def webp(n, a, q):
    global tot
    im = a if a.ndim == 2 else cv2.cvtColor(a, cv2.COLOR_RGBA2BGRA if a.shape[2] == 4 else cv2.COLOR_RGB2BGR); cv2.imwrite(str(O / n), im, [cv2.IMWRITE_WEBP_QUALITY, q]); z = (O / n).stat().st_size; tot += z; print(n, z // 1024, 'KB')
def tint(a, m, sat=1.):
    f = a[..., :3].astype(np.float32); g = f.mean(2, keepdims=True); a = a.astype(np.float32).copy(); a[..., :3] = np.clip((g + (f - g) * sat) * np.array(m, np.float32), 0, 255); return a
def pic(n, *k): return next(f for j in k for f in glob.glob(f'{S}/{n}/1k/*_{j}_1k.*'))
def flat(im, k):
    f = im.astype(np.float32); w = np.concatenate([np.concatenate([f] * 3, 1)] * 3, 0)[512:-512, 512:-512]; lo = cv2.resize(cv2.GaussianBlur(cv2.resize(w, (256, 256), interpolation=cv2.INTER_AREA), (0, 0), 14), (2048, 2048), interpolation=cv2.INTER_CUBIC)[512:1536, 512:1536]; return np.clip(f - k * (lo - f.reshape(-1, 3).mean(0).reshape(1, 1, 3)), 0, 255)
G = {'asphalt': ('gravel_floor_03', (.74, .75, .78), .5, .9), 'farmpack': ('gravel_ground_01', (.86, .80, .70), .8, .8), 'farmsoil': ('farm_soil', (.95, .92, .88), .85, .6), 'farmgrass': ('grass_ground', (.72, .98, .52), 1.1, .8), 'field': ('grass_path_2', (.74, .82, .60), .9, .8),
     'snowpack': ('snow_02', (1.12, 1.14, 1.17), .6, .6), 'snowloose': ('snow_01', (1.14, 1.16, 1.19), .6, .8), 'snowgrass': ('snow_03', (1.0, 1.02, 1.05), .5, .6), 'greyrock': ('aerial_rocks_04', (.92, .94, 1.0), .22, .6),
     'despack': ('dry_ground_rocks', (1.0, .84, .70), .85, .8), 'desloose': ('gravelly_sand', (1.12, .92, .76), .9, .8), 'desbank': ('rocky_trail_02', (1.04, .88, .76), 1.0, .8), 'dessand': ('dirt_floor', (.98, .82, .68), 1.0, .8), 'desred': ('red_sand', (1.18, .98, .82), 1.0, .8), 'descrack': ('mud_cracked_dry_03', (.86, .72, .60), .9, .6), 'desrock': ('cliff_side', (.96, .84, .78), .9, .4),
     'coastpack': ('coast_sand_01', (1.06, 1.0, .90), .9, .8), 'coastloose': ('coast_sand_03', (1.18, 1.10, .96), 1., .8), 'coastdamp': ('damp_sand', (1.05, 1.02, .98), .7, .8), 'sand': ('aerial_beach_01', (1.22, 1.12, .94), 1.2, .8), 'coastgrass': ('withered_grass', (.86, .88, .66), .9, .8), 'coastrock': ('coast_land_rocks_01', (1.0, 1.0, .98), .6, .6),
     'concrete': ('ground_grey', (.92, .92, .92), .6, .8), 'ballast': ('gray_rocks', (.86, .86, .88), .6, .8)}
for k, (n, m, s, fl) in G.items():
    im = cv2.resize(cv2.cvtColor(cv2.imread(pic(n, 'diff', 'diffuse', 'col')), cv2.COLOR_BGR2RGB), (1024, 1024)); webp(f'g_{k}.webp', np.clip(tint(flat(im, fl), m, s), 0, 255).astype(np.uint8), 74)
    try: h = cv2.resize(cv2.imread(pic(n, 'disp', 'height', 'bump'), 0), (1024, 1024)).astype(np.float32)
    except StopIteration: h = im.mean(2).astype(np.float32)
    h -= cv2.GaussianBlur(h, (0, 0), 40) * .7; a, b = np.quantile(h, [.01, .99]); webp(f'h_{k}.webp', np.clip((h - a) / (b - a) * 255, 0, 255).astype(np.uint8), 62)
# forest heights again, one to a file, so that any country can use any ground
for i in range(7):
    im = cv2.cvtColor(cv2.imread(str(O / f'height{i // 3}.webp')), cv2.COLOR_BGR2RGB)[..., i % 3]; webp(f'h_f{i}.webp', im, 62)
d = np.load(B + '/trees_snow.npz'); webp('trees_far_snow.webp', d['imp'], 80); br = np.concatenate([d['bra'], np.zeros((256, 2048, 4), np.uint8)]); old = cv2.cvtColor(cv2.imread(str(O / 'branches.webp'), -1), cv2.COLOR_BGRA2RGBA); br[1024:] = old[1024:]; webp('branches_snow.webp', br, 82)
w = pickle.load(open(B + '/warm.pkl', 'rb')); webp('trees_far_warm.webp', w['imp'], 80); webp('leaves_warm.webp', w['near'][:1792], 82); V, X, T, v0, x0 = [], [], [], 0, 0
for t in w['trees']:
    v = t['v']; q = np.zeros((len(v), 10), np.int16); q[:, :3] = np.round(v[:, :3] * 2000); q[:, 3:6] = np.round(v[:, 3:6] * 32000); q[:, 6] = np.round(v[:, 6] * 32000); q[:, 7] = np.round(np.clip(v[:, 7] * 2048 / 1792, 0, 1) * 32000); q[:, 8] = np.round(v[:, 8] * 10000); q[:, 9] = np.round(v[:, 9] * 10000); V.append(q); X.append(t['x'].astype(np.uint16)); T.append(dict(name=t['name'], H=t['H'], R=t['R'], views=t['views'], r1=t['r1'], g=[v0, len(v), x0, len(t['x'])])); v0 += len(v); x0 += len(t['x'])
for n in ('dry', 'farm'): webp(f'plants_{n}.webp', np.load(f'{B}/plants_{n}.npz')['p'], 80)
out, tex = pickle.load(open(B + '/solid_dry.pkl', 'rb')); A = np.zeros((1536, 2048, 3), np.uint8)
for k, t in enumerate(tex):
    im = cv2.cvtColor(cv2.imread(t), cv2.COLOR_BGR2RGB).astype(np.float32); r, c = divmod(k, 4); A[r*512:(r+1)*512, c*512:(c+1)*512] = cv2.resize(np.clip(im, 0, 255), (512, 512), interpolation=cv2.INTER_AREA)
webp('things_dry.webp', A, 78); TV, TI, M, a0, b0 = [], [], [], 0, 0
for o in out:
    v = o['v']; r, c = divmod(o['t'], 4); u = np.clip(v[:, 6] % 1.0001, .004, .996); y = np.clip(v[:, 7] % 1.0001, .004, .996); big = v[:, :3].__abs__().max() > 6.4; k = .25 if big else 1; q = np.zeros((len(v), 8), np.int16); q[:, :3] = np.round(v[:, :3] * 5000 * k); q[:, 3:6] = np.round(v[:, 3:6] * 32000); q[:, 6] = np.round((c + u) / 4 * 32000); q[:, 7] = np.round((r + y) / 3 * 32000); TV.append(q); TI.append(o['x']); M.append([o['n'], a0, len(v), b0, len(o['x']), [round(float(z) * k, 2) for z in o['sz']], 1 / k]); a0 += len(v); b0 += len(o['x'])
e = lambda L, t: base64.b64encode(np.concatenate(L).astype(t).tobytes()).decode()
js = '/* baked from CC0 scans (Poly Haven): see tools/rally-world/pack2.py */\nTGKRWData.warm = ' + json.dumps(dict(trees=T, v=e(V, np.int16), x=e(X, np.uint16)), separators=(',', ':')) + ';\nTGKRWData.dry = ' + json.dumps(dict(things=M, v=e(TV, np.int16), x=e(TI, np.uint16)), separators=(',', ':')) + ';\nTGKRWData.plantsDry = ' + json.dumps(np.load(B + '/plants_dry.npz')['s'].tolist()) + ';\nTGKRWData.plantsFarm = ' + json.dumps(np.load(B + '/plants_farm.npz')['s'].tolist()) + ';\n'
(O / 'data2.js').write_text(js); print('data2.js', len(js) // 1024, 'KB; total', tot // 1024, 'KB')
