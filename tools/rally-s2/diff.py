"""S2: dot by dot. python3 diff.py DIR_A DIR_B"""
import sys, os, numpy as np
from PIL import Image
a, b = sys.argv[1:3]
for f in sorted(os.listdir(a)):
    g = f
    if not os.path.exists(os.path.join(b, g)): print(f, 'missing'); continue
    A = np.asarray(Image.open(os.path.join(a, f)).convert('RGB')).astype(int); B = np.asarray(Image.open(os.path.join(b, g)).convert('RGB')).astype(int); d = np.abs(A - B).max(2); n = d.size
    print('%-26s dots %d  any difference %d (%.3f%%)  over 4: %d  over 16: %d  largest %d' % (f, n, (d > 0).sum(), 100 * (d > 0).sum() / n, (d > 4).sum(), (d > 16).sum(), d.max()))
