"""Packs the forest pictures of Rally for the graphics chip (KTX2, Basis Universal). The webp files stay as they are.   BASISU=path/to/basisu python3 tools/ktx/pack.py
Trees, branches, plants, rocks: ETC1S with all smaller sizes. Ground: color and height in one picture, UASTC: fN_m (512 and smaller) and fN_h (the 1024 size alone, High only, fetched later). basisu comes from the npm package basis_universal."""
import os, subprocess as P, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
S, O, B = 'assets/rally-world/', 'assets/rally-ktx/', os.environ['BASISU']; T = tempfile.mkdtemp(); M = ['-mipmap', '-mip_linear', '-mip_filter', 'box']; U = ['-uastc', '-uastc_level', '2', '-uastc_rdo_l', '1', '-uastc_rdo_d', '32768', '-ktx2_zstandard_level', '19']
def go(im, n, a): im.save(T + '/' + n + '.png'); P.run([B, '-ktx2', *a, '-file', T + '/' + n + '.png', '-output_file', O + n + '.ktx2'], check=True, capture_output=True); print(n, im.size, im.mode, os.path.getsize(O + n + '.ktx2') // 1000, 'kB', flush=True)
J = [(Image.open(S + n + '.webp'), n, ['-q', '255', '-comp_level', '2', *M]) for n in ('trees_far', 'branches', 'plants', 'things')]
for n in ['f%d' % i for i in range(7)] + ['asphalt']:
    a, b = ('ground' + n[1] if n[0] == 'f' else 'g_' + n), 'h_' + n; c = Image.open(S + a + '.webp').convert('RGB'); h = Image.open(S + b + '.webp').convert('RGB').split()[0]; im = Image.merge('RGBA', (*c.split(), h)); assert im.size == (1024, 1024), (n, im.size)
    J += [(im.resize((512, 512), Image.BOX), n + '_m', U + M), (im, n + '_h', U)]
with ThreadPoolExecutor(2) as X: list(X.map(lambda j: go(*j), J))
