#!/usr/bin/env python3
"""Renders the sky pictures (sky.c) and writes assets/sky/<name>.webp and tools/world-look/skies.json (the colors of the haze that go with each). usage: skies.py [name ...]"""
import subprocess, os, sys, json, pathlib, numpy as np
from PIL import Image
R = pathlib.Path(__file__).resolve().parents[2]; H = R / 'tools/world-look'; A = R / 'assets/sky'; A.mkdir(exist_ok=True)
G = (-100, 36, 64); L = (-60, 90, 40); K = (-110, 15, 58)      # the sun of Arcade, Realistic and Drift on a clear day, and Rally's
#        seed cover thick base top haze cirrus dust expo, sun
S = {'forest': (3, .42, .045, 1300, 3200, 1.0, .5, 0, 6, G), 'country': (11, .38, .045, 1400, 2700, 1.2, .5, 0, 6, G), 'mountain': (17, .37, .050, 1700, 3700, .6, .5, 0, 6, G), 'valley': (23, .50, .045, 1200, 3000, 1.5, .3, 0, 6, G),
     'alps': (31, .30, .040, 1900, 3300, .5, .9, 0, 6, G), 'desert': (41, .22, .035, 2600, 3900, 2.6, .9, 1, 6, G), 'canyon': (47, .30, .045, 2300, 4100, 1.6, .7, .7, 6, G), 'beach': (53, .34, .045, 1000, 2400, 1.6, .4, 0, 6, G),
     'd_green': (71, .36, .040, 1400, 3000, 1.3, .9, .15, 11, K), 'd_mount': (73, .32, .045, 1800, 3700, .8, .9, 0, 11, K), 'd_dry': (79, .20, .035, 2400, 3900, 2.0, 1, .5, 11, K),      # an evening
     'w_over': (83, .97, .030, 1000, 2700, 2.2, 0, 0, 7.5, (-60, 90, 40)), 'night': (89, .36, .040, 1500, 3100, .8, .6, 0, 6, (-60, 85, 38)),      # closed cloud (rain, snow and dust tint it), and a night lit by the moon
     'r_peak': (19, .34, .050, 1800, 3700, .6, .6, 0, 5.4, L),
     'r_forest': (5, .42, .045, 1300, 3200, 1.0, .5, 0, 5.4, L), 'r_rain': (61, .74, .040, 900, 2600, 2.2, 0, 0, 5.4, L), 'r_farm': (13, .38, .045, 1400, 2700, 1.2, .5, 0, 5.4, L), 'r_alps': (33, .32, .040, 1900, 3300, .5, .8, 0, 5.4, L), 'r_desert': (43, .22, .035, 2600, 3900, 2.6, .9, 1, 5.4, L), 'r_coast': (57, .36, .045, 1000, 2400, 1.6, .4, 0, 5.4, L)}
W, HH = 4096, 1024; exe = '/tmp/tgk_sky'; subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', str(H / 'sky.c'), '-o', exe, '-lm'])
J = json.loads((H / 'skies.json').read_text()) if (H / 'skies.json').exists() else {}
for k in sys.argv[1:] or S:
    *p, sun = S[k]; t = '/tmp/tgk_sky_%s.ppm' % k; os.path.exists(t) and os.environ.get('REUSE') or subprocess.check_call([exe, t, str(W), str(HH)] + [str(x) for x in p] + [str(x) for x in sun]); im = Image.open(t)
    if k[:2] == 'd_': b = np.asarray(im, float) / 255; b = b ** np.array([1.18, 1.42, 1.50]) * np.array([1.03, .95, .90]); im = Image.fromarray((np.clip(b, 0, 1) * 255 + .5).astype('uint8'))      # evening: deeper and warmer
    if k == 'w_over': b = np.asarray(im, float) / 255; l = (b @ np.array([.3, .59, .11]))[..., None]; b = l * .9 + b * .1; b = .74 + (b - .80) * .72; im = Image.fromarray((np.clip(b, 0, 1) * 255 + .5).astype('uint8'))      # no blue holes, no burnt white
    if k == 'night': b = np.asarray(im, float) / 255; l = b @ np.array([.3, .59, .11]); b = (b * .35 + l[..., None] * .65) ** 1.9 * np.array([.24, .31, .46]) + np.array([.010, .016, .034]); im = Image.fromarray((np.clip(b, 0, 1) * 255 + .5).astype('uint8'))
    im.save(A / (k + '.webp'), quality=84, method=6)
    a = np.asarray(im, float) / 255; row = lambda e: int((1 - ((e + .6) / 90.6) ** (1 / 1.35)) * HH); b = a[row(2.2):row(.3)].mean(0); az = np.degrees(np.arctan2(sun[2], sun[0])) % 360; roll = lambda d, w=25: b[[int(((az + d + q) % 360) / 360 * W) for q in range(-w, w)]].mean(0)
    c = lambda v: [round(float(x), 3) for x in v]; J[k] = {'fog': c(b.mean(0)), 'sun': c(roll(0)), 'side': c((roll(90) + roll(-90)) / 2), 'back': c(roll(180)), 'top': c(a[row(75):row(45)].mean((0, 1))), 'kb': round((A / (k + '.webp')).stat().st_size / 1024)}; (H / 'skies.json').write_text(json.dumps(J, indent=1)); print(k, J[k], flush=True)
